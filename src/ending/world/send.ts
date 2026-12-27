import {unpack} from '../../overture/plates.ts'
import {ahead,strips} from '../../glass/cut.ts'
import {DataTexture,LinearFilter,LinearMipmapLinearFilter,SRGBColorSpace,type ColorSpace,type Texture,type WebGLRenderer} from 'three'
import type {Step} from '../../overture/shaders.ts'

// A picture or a painted canvas goes to the graphics card in strips. All of it
// at once would hold up the film that is playing: Safari needs 6 to 10
// milliseconds for a million pixels.
export interface SendOptions{color?:ColorSpace,mipmaps?:boolean,aniso?:number}
const most=200000
// Rows y to y+n of a picture, with the bottom row first if `turned`. In two
// steps, because a cut that is turned at once is counted from the bottom edge
// in WebKit and from the top in Chrome. A whole strip leaves nothing to count.
// With 'premultiply', Safari 27.0 would multiply twice, once for each step (glass/cut.ts).
// No cut-out goes that way today: with 'none' the colours arrive as they are.
export async function strip(from:ImageBitmapSource,y:number,w:number,n:number,turned=true,premultiplyAlpha:PremultiplyAlpha='none'){
  const cut=await createImageBitmap(from,0,y,w,n,{premultiplyAlpha})
  if(!turned)return cut
  try{return await createImageBitmap(cut,{imageOrientation:'flipY',premultiplyAlpha})}finally{cut.close()}
}
export function* send(r:WebGLRenderer,image:HTMLImageElement|HTMLCanvasElement,{color=SRGBColorSpace,mipmaps=true,aniso=8}:SendOptions={}):Generator<Step,Texture>{
  const w='naturalWidth' in image?image.naturalWidth:image.width,h='naturalHeight' in image?image.naturalHeight:image.height
  const t=new DataTexture(null,w,h)
  t.colorSpace=color;t.generateMipmaps=mipmaps;t.magFilter=LinearFilter;t.minFilter=mipmaps?LinearMipmapLinearFilter:LinearFilter;t.anisotropy=aniso
  // Whoever stops in the middle gets everything back.
  let sent=false,gone=false
  const now:{whole?:ImageBitmap,strips?:ReturnType<typeof strips>}={}
  try{
    // Three.js only makes the room for it.
    t.source.dataReady=false;t.needsUpdate=true;r.initTexture(t);yield 'work'
    const g=r.getContext() as WebGL2RenderingContext,rows=Math.max(8,Math.floor(most/w))
    const bind=()=>r.state.bindTexture(g.TEXTURE_2D,(r.properties.get(t) as {__webglTexture:WebGLTexture}).__webglTexture)
    // WebKit unpacks a picture with transparency again for every strip that is
    // cut from the <img>, 20 to 40 milliseconds each. So it is unpacked once,
    // and by decode(), away from the page: what was unpacked while loading may
    // have been thrown away by now.
    let from:ImageBitmapSource=image
    if('naturalWidth' in image){
      let failed=false
      image.decode().catch(()=>{}).then(()=>unpack(image,{premultiplyAlpha:'none'})).then(b=>{if(gone)b.close();else now.whole=b},()=>{failed=true})
      while(!now.whole&&!failed)yield 'wait'
      from=now.whole??image
    }
    now.strips=strips(h,rows,(y,n)=>strip(from,y,w,n),'naturalWidth' in image&&!now.whole?1:ahead)
    for(let y=0;y<h;y+=rows){
      const n=Math.min(rows,h-y),cut=yield* now.strips.take()
      bind()
      g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
      g.pixelStorei(g.UNPACK_ALIGNMENT,4);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE)
      g.texSubImage2D(g.TEXTURE_2D,0,0,h-y-n,w,n,g.RGBA,g.UNSIGNED_BYTE,cut);cut.close()
      yield 'work'
    }
    if(mipmaps){bind();g.generateMipmap(g.TEXTURE_2D);yield 'work'}
    sent=true
    return t
  }finally{gone=true;now.whole?.close();now.strips?.close();if(!sent)t.dispose()}
}
