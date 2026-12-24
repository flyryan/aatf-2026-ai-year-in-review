import {DataArrayTexture,DataTexture,LinearFilter,LinearMipmapLinearFilter,RedFormat,UnsignedByteType,ClampToEdgeWrapping,type WebGLRenderer} from 'three'
import type {Step} from '../../overture/shaders.ts'
import type {Kit} from '../station.ts'
import {address} from '../../overture/stream.ts'

// Three grey pages hold every cover and every second of the film, see
// art/ending/year/windows.mjs: brightness on the first two, colour on the third.
const page=4096,strip=1024
export const files=Array.from({length:3},(_,p)=>Array.from({length:page/strip},(_,s)=>'ending/year/w'+p+s+'.avif')).flat()
export const near={w:896,h:392,count:6}
export const cells=/* glsl */`
uniform highp sampler2D pageA;
uniform highp sampler2D pageB;
uniform highp sampler2D pageC;
uniform highp sampler2DArray close1;
vec3 fromParts(float y,float b,float r){return clamp(vec3(y+1.402*(r-.502),y-.344*(b-.502)-.714*(r-.502),y+1.772*(b-.502)),0.,1.);}
vec2 cellAt(float i,float across,vec2 size,float gap){return vec2(mod(i,across),floor(i/across+.001))*(size+2.*gap)+gap;}
// A second of the film, q from the top left corner.
vec3 filmInk(float i,vec2 q,float lod){
  q=clamp(q,0.,1.);
  float first=step(i,1529.5);
  vec2 y=(cellAt(i-(1.-first)*1530.,30.,vec2(128.,72.),4.)+q*vec2(128.,72.))/4096.;
  vec2 s=vec2(64.,36.);
  vec2 b=(cellAt(2.*i,60.,s,2.)+q*s)/4096.,r=(cellAt(2.*i+1.,60.,s,2.)+q*s)/4096.;
  float l=min(lod,3.),c=clamp(lod-1.,0.,2.);
  return fromParts(first>.5?textureLod(pageA,y,l).r:textureLod(pageB,y,l).r,textureLod(pageC,b,c).r,textureLod(pageC,r,c).r);
}
vec3 coverInk(float i,vec2 q,float lod){
  q=clamp(q,0.,1.);
  vec2 y=(vec2(0.,1120.)+cellAt(i,15.,vec2(256.,112.),3.)+q*vec2(256.,112.))/4096.;
  vec2 s=vec2(128.,56.),o=vec2(0.,2600.);
  vec2 b=(o+cellAt(2.*i,31.,s,2.)+q*s)/4096.,r=(o+cellAt(2.*i+1.,31.,s,2.)+q*s)/4096.;
  float l=min(lod,3.),c=clamp(lod-1.,0.,2.);
  return fromParts(textureLod(pageB,y,l).r,textureLod(pageC,b,c).r,textureLod(pageC,r,c).r);
}`
// WebKit decodes off the page's thread only for an element, the others only
// for a file. Then the card gets it in pieces, one a step.
type Whole=HTMLImageElement|ImageBitmap
const how={premultiplyAlpha:'none',colorSpaceConversion:'none'} as const
async function open(url:string):Promise<Whole>{
  if(navigator.vendor.startsWith('Apple')){
    const image=new Image();image.src=url
    await image.decode()
    return image
  }
  const reply=await fetch(url)
  if(!reply.ok)throw Error(url.slice(0,80)+' '+reply.status)
  return createImageBitmap(await reply.blob(),how)
}
function* pieces(whole:Whole,w:number,h:number,rows:number,put:(piece:ImageBitmap,y:number,n:number)=>void):Generator<Step>{
  try{
    for(let y=0;y<h;y+=rows){
      const n=Math.min(rows,h-y);let piece:ImageBitmap|undefined,failed:unknown
      createImageBitmap(whole,0,y,w,n,how).then(p=>{piece=p},e=>{failed=e??Error('piece')})
      while(!piece){if(failed)throw failed;yield 'wait'}
      put(piece,y,n);piece.close()
      yield 'work'
    }
  }finally{if('close' in whole)whole.close();else whole.removeAttribute('src')}
}
export class Pages{
  readonly sheets=Array.from({length:3},()=>new DataTexture(null,page,page))
  readonly close=new DataArrayTexture(null,near.w,near.h,near.count)
  constructor(){
    for(const t of this.sheets){
      t.format=RedFormat;t.type=UnsignedByteType;t.internalFormat='R8'
      t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter
      t.wrapS=t.wrapT=ClampToEdgeWrapping;t.generateMipmaps=false;t.unpackAlignment=1
    }
  }
  // The card gets one strip a step. Pictures load side by side beforehand.
  *load(kit:Kit):Generator<Step>{
    const r:WebGLRenderer=kit.renderer,gl=r.getContext() as WebGL2RenderingContext,flat=gl.TEXTURE_2D
    // One page a step: the card finds the memory for it when it is first used.
    const own=[] as WebGLTexture[]
    for(const t of this.sheets){
      const one=gl.createTexture()!
      own.push(one);this.mine.push(()=>gl.deleteTexture(one))
      ;(r.properties.get(t) as {__webglTexture:WebGLTexture}).__webglTexture=one
      Object.assign(r.properties.get(t) as object,{__webglInit:true,__version:t.version})
      r.state.bindTexture(flat,one)
      gl.texStorage2D(flat,4,gl.R8,page,page)
      for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(flat,k,v)
      // The first piece in a new page would make the browser blank all of it by
      // hand. The card does that in no time.
      const blank=gl.createFramebuffer()
      r.state.bindFramebuffer(gl.FRAMEBUFFER,blank)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,flat,one,0)
      gl.clearBufferfv(gl.COLOR,0,[0,0,0,0])
      r.state.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(blank)
      yield 'work'
    }
    // Two on their way, so that decoding never waits for the line.
    const coming=files.map(()=>undefined as Promise<Whole>|undefined)
    const ask=(i:number)=>{if(i<files.length)coming[i]??=open(address(files[i]))}
    for(let i=0;i<files.length;i++){
      ask(i);ask(i+1)
      let image:Whole|undefined,failed:unknown
      coming[i]!.then(p=>{image=p},e=>{failed=e??Error(files[i])})
      while(!image){if(failed)throw failed;yield 'wait'}
      yield* pieces(image,page,strip,128,(piece,y,n)=>{
        r.state.bindTexture(flat,own[Math.floor(i/4)])
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
        gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
        gl.texSubImage2D(flat,0,0,i%4*strip+y,page,n,gl.RED,gl.UNSIGNED_BYTE,piece)
      })
    }
    for(const one of own){r.state.bindTexture(flat,one);gl.generateMipmap(flat);yield 'work'}
    yield* this.loadNear(r,gl)
  }
  // The six covers one stands in front of, in colour and larger.
  private *loadNear(r:WebGLRenderer,gl:WebGL2RenderingContext):Generator<Step>{
    const own=gl.createTexture()!,t=this.close
    this.mine.push(()=>gl.deleteTexture(own))
    ;(r.properties.get(t) as {__webglTexture:WebGLTexture}).__webglTexture=own
    Object.assign(r.properties.get(t) as object,{__webglInit:true,__version:t.version})
    const bind=()=>r.state.bindTexture(gl.TEXTURE_2D_ARRAY,own)
    bind()
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY,6,gl.RGBA8,near.w,near.h,near.count)
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,v)
    const coming=Array.from({length:near.count},(_,i)=>open(address('ending/year/near'+i+'.avif')))
    for(const [i,one] of coming.entries()){
      let image:Whole|undefined,failed:unknown
      one.then(p=>{image=p},e=>{failed=e??Error('near'+i)})
      while(!image){if(failed)throw failed;yield 'wait'}
      yield* pieces(image,near.w,near.h,near.h,piece=>{
        bind()
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
        gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,near.w,near.h,1,gl.RGBA,gl.UNSIGNED_BYTE,piece)
      })
    }
    bind();gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
    yield 'work'
  }
  // Known from the first moment: a station can be dropped while it still loads.
  private readonly mine:(()=>void)[]=[]
  dispose(){for(const free of this.mine.splice(0))free();for(const t of this.sheets)t.dispose();this.close.dispose()}
}
