import {CanvasTexture,Group,Mesh,PlaneGeometry,ShaderMaterial,LinearFilter,LinearMipmapLinearFilter,BufferGeometry,Float32BufferAttribute,Points,
  CustomBlending,AddEquation,OneFactor,ZeroFactor,DoubleSide,SRGBColorSpace,type IUniform,type Texture} from 'three'
import type {Kit,Step} from '../station.ts'
import {noise} from '../world/glsl.ts'
import {typed,typedVertex,typing} from '../world/type.ts'
import {random} from './city.ts'

// Large words made of light. Sparks leave the lit windows, find their place in
// a letter, and the letter begins to burn where they arrive.
export interface Run{text:string,font?:string,color?:string}
export interface Row{runs:Run[],size:number,gap?:number,track?:number,badge?:number}
// `mirror` is how bright it lies in the water, 1 as usual.
export interface Sign{rows:Row[],badge?:HTMLImageElement,align?:'left'|'center',mirror?:number}
export const cream='#fff8e4',gold='#ffd176'
const face=(font:string,px:number)=>font.replace(' ',' '+px+'px ')+', Jet, sans-serif'

// Rows are measured in parts of the sign's own width.
export function paintSign({rows,badge,align='center'}:Sign,width:number){
  const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true})!
  const px=Math.round(width),pad=Math.round(px*.02)
  let high=pad
  const spots=rows.map(r=>{high+=(r.gap??0)*px+r.size*px*.78;const y=high;high+=r.size*px*.24;return y})
  c.canvas.width=px+2*pad;c.canvas.height=Math.ceil(high+pad)
  c.textBaseline='alphabetic';c.imageSmoothingQuality='high'
  const at:Record<string,[x:number,y:number,wide:number,size:number]>={}
  rows.forEach((r,i)=>{
    const size=r.size*px,mark=badge&&r.badge?r.badge*px:0,space=mark*.2
    c.letterSpacing=(r.track??0)*size+'px'
    const wide=r.runs.map(run=>{c.font=face(run.font??'700 Gotham',size);return c.measureText(run.text).width}),all=wide.reduce((a,b)=>a+b,0)+mark+space
    let x=pad+(align==='left'?0:(px-all)/2)
    if(mark){c.drawImage(badge!,x,spots[i]-size*.36-mark/2,mark,mark);x+=mark+space}
    r.runs.forEach((run,k)=>{c.font=face(run.font??'700 Gotham',size);c.fillStyle=run.color??cream;c.fillText(run.text,x,spots[i]);at[run.text]=[x,spots[i],wide[k],size];x+=wide[k]})
  })
  const W=c.canvas.width,H=c.canvas.height
  // One word's place on the sign, in parts of its width, from its middle.
  return {canvas:c.canvas,data:()=>c.getImageData(0,0,W,H).data,where(text:string){
    const [x,y,wide,size]=at[text]
    return {x0:x/W-.5,x1:(x+wide)/W-.5,y0:(H/2-y-size*.06)/W,y1:(H/2-y+size*.76)/W}
  }}
}
// Painted type on its way to the graphics card. While a station is prepared it
// goes in strips. After a change of size it has to be there at once.
export function* carry(kit:Kit,canvas:HTMLCanvasElement,mipmaps:boolean,now:boolean):Generator<Step,Texture>{
  const aniso=mipmaps?4:1
  if(!now)return yield* kit.send(canvas,{mipmaps,aniso})
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace;map.generateMipmaps=mipmaps;map.minFilter=mipmaps?LinearMipmapLinearFilter:LinearFilter;map.magFilter=LinearFilter;map.anisotropy=aniso
  return map
}
export interface Letters{
  readonly root:Group
  readonly ratio:number
  // `come` 0 to 1 lights it, `go` 0 to 1 lets it fall apart again.
  set(come:number,go:number,bright?:number):void
  dispose():void
}
export function* letters(kit:Kit,sign:Sign,width:number,sparks:number,from:readonly (readonly [number,number,number])[],now:boolean):Generator<Step,Letters>{
  const c=paintSign(sign,width),{width:w,height:h}=c.canvas,ratio=h/w
  if(!now)yield 'work'
  const data=c.data()
  if(!now)yield 'work'
  // Every spark ends on a lit point of a letter.
  const step=Math.max(1,Math.floor(w/900)),spots:number[]=[]
  for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step)if(data[(y*w+x)*4+3]>140)spots.push(x,y)
  const rand=random(77),p:number[]=[],start:number[]=[],ink:number[]=[],seed:number[]=[]
  for(let i=0;i<sparks&&spots.length;i++){
    const k=Math.floor(rand()*spots.length/2)*2,x=spots[k],y=spots[k+1],o=(y*w+x)*4
    p.push(x/w-.5,(.5-y/h)*ratio,0);start.push(...from[Math.floor(rand()*from.length)]);ink.push(data[o]/255,data[o+1]/255,data[o+2]/255);seed.push(rand(),rand(),rand(),rand())
  }
  if(!now)yield 'work'
  const map=yield* carry(kit,c.canvas,true,now)
  const u:Record<string,IUniform>={map:{value:map},come:{value:0},go:{value:0},bright:{value:1},ratio:{value:ratio},mirror:{value:sign.mirror??1},reach:kit.air.reach,now:kit.air.now,...typing(kit)}
  const plate=new PlaneGeometry(1,ratio),dots=new BufferGeometry()
  dots.setAttribute('position',new Float32BufferAttribute(p,3));dots.setAttribute('start',new Float32BufferAttribute(start,3));dots.setAttribute('ink',new Float32BufferAttribute(ink,3));dots.setAttribute('seed',new Float32BufferAttribute(seed,4))
  const root=new Group(),made:ShaderMaterial[]=[]
  for(const flip of [1,-1]){
    const words=new ShaderMaterial({uniforms:{...u,flipY:{value:flip}},transparent:true,depthWrite:false,depthTest:flip<0,side:DoubleSide,
      vertexShader:`uniform float flipY;varying vec2 at;varying float up;${typedVertex}
void main(){at=uv;vec4 p=modelMatrix*vec4(position,1.);up=p.y;p.y*=flipY;vec4 v=viewMatrix*p;soften(v);gl_Position=projectionMatrix*v;}`,
      fragmentShader:`uniform sampler2D map;uniform float come;uniform float go;uniform float bright;uniform float flipY;uniform float ratio;uniform float mirror;varying vec2 at;varying float up;uniform float now;${noise}${typed}
        // In the lake: dimmer and softer the farther it stands above the water.
        vec4 mirrored(vec2 q){
          float r=.005+.026*at.y,lod=log2(max(1.,r*.55*float(textureSize(map,0).x)));vec4 sum=vec4(0.);
          for(int i=0;i<8;i++){float a=float(i)*2.39996,d=r*sqrt((float(i)+.5)/8.);sum+=textureLod(map,q+vec2(cos(a),sin(a)*1.7/ratio)*d,lod);}
          return sum*.125;
        }
        void main(){
          // The lake is still, but it is water.
          vec2 q=at;if(flipY<0.)q.x+=.0010*sin(at.y*118.+now*1.1)+.0009*sin(at.y*61.-now*.7);
          vec4 s=flipY<0.?mirrored(q):ink(map,q);
          float grain=value(at*vec2(130.,130.*ratio)),order=at.x*.55+(1.-at.y)*.2+grain*.25;
          float on=smoothstep(0.,.12,come*1.55-order-.03),fresh=on*(1.-smoothstep(.12,.5,come*1.55-order-.03));
          float off=1.-smoothstep(0.,.2,go*1.25-order);
          float a=s.a*on*off;
          vec3 c=s.rgb*(1.02+1.2*fresh)*bright;
          if(flipY<0.){if(up<0.)discard;a*=mirror*mix(.20,.075,at.y)*smoothstep(0.,.03,min(at.x,1.-at.x));c*=vec3(.80,.90,1.);}
          gl_FragColor=vec4(c,a);
        }`})
    const board=new Mesh(plate,words);board.renderOrder=flip<0?-40:60;board.layers.set(flip<0?1:3)
    const lights=new ShaderMaterial({uniforms:{...u,flipY:{value:flip}},transparent:true,depthWrite:false,depthTest:false,
      blending:CustomBlending,blendEquation:AddEquation,blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor,
      vertexShader:`uniform float come;uniform float go;uniform float flipY;uniform vec2 size;uniform float ratio;attribute vec3 start;attribute vec3 ink;attribute vec4 seed;varying vec3 c;
        void main(){
          float order=(position.x+.5)*.55+(.5-position.y/ratio)*.2+seed.x*.25,arrive=(order+.03)/1.55;
          float k=clamp((come-arrive+.42)/.42,0.,1.),e=k*k*(3.-2.*k);
          vec3 p=mix(start,position,e);
          // Up out of the street first, then over in a wide bow.
          p.y+=sin(e*3.14159)*.10*(.4+seed.x);p.x+=sin(e*6.28318)*.05*(seed.y-.5);
          float leave=clamp((go*1.25-order)/.5,0.,1.);
          p+=vec3((seed.y-.5)*.24,-.10-.5*seed.z,(seed.w-.5)*.3)*leave*leave;
          vec4 q=modelMatrix*vec4(p,1.);q.y*=flipY;
          vec4 v=viewMatrix*q;gl_Position=projectionMatrix*v;
          float show=smoothstep(0.,.12,k)*(1.-smoothstep(.86,1.,k))+smoothstep(0.,.05,leave)*(1.-leave)*1.1;
          // Many of them set out before the first letter: they light up, all at once would be a flash.
          show*=smoothstep(0.,.12,come);
          float d=mix(2.6,1.5,k)*(.6+.8*seed.w)*size.y/1080.;gl_PointSize=max(1.2,d);
          c=ink*ink*show*(1.1+1.6*seed.x)*(flipY<0.?.16:1.);
          if(show<.003)gl_Position=vec4(-3.,0.,0.,1.);
        }`,
      fragmentShader:`varying vec3 c;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(c*(1.-r)*1.6,0.);}`})
    const cloud=new Points(dots,lights);cloud.renderOrder=flip<0?-39:61;cloud.layers.set(flip<0?1:3)
    board.frustumCulled=cloud.frustumCulled=false
    root.add(board,cloud);made.push(words,lights)
  }
  return {root,ratio,
    set(come,go,bright=1){root.visible=come>.001&&go<.999;u.come.value=come;u.go.value=go;u.bright.value=bright},
    dispose(){plate.dispose();dots.dispose();map.dispose();for(const m of made)m.dispose()}
  }
}
