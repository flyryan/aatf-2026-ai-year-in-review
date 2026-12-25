import * as T from 'three'
import type {Ascent} from '../../september/ascent.ts'
import {ascent} from './stand.ts'
import {coatSheet,pawSheet,portraitSheet,rig,type Rig} from '../../september/pose.ts'
import {source} from '../../overture/plates.ts'
import {witness,type WitnessArt} from '../../september/witness.ts'
import {grips} from '../../september/turn.ts'
import {mix,smooth} from '../../stage/math.ts'
import {beats,filmTime} from './clock.ts'
import {Rows} from './rows.ts'

// Skunky is painted anew for every frame, as in the film. A painted picture
// costs the way to the card by its size, so his sheet is just as large as he is.
// While he stands behind the rail, his paws lie over it: they get the row below.

// How far he and his paws reach from the paw on the rail, in the units of his
// painting: measured over the whole station, in five shapes of screen.
export const him=[-279,-512,588,297],paws=[-215,-58,40,24]
const behind=(eye:Ascent)=>eye.orbit<.541
type Box=[number,number,number,number]
// The part of it that is on the screen, in whole pixels.
export function box(eye:Ascent,r:Rig,part:readonly number[]):Box{
  const {x,y}=r.origin,s=r.size,x0=Math.max(0,Math.floor(x+part[0]*s)-2),y0=Math.max(0,Math.floor(y+part[1]*s)-2)
  return [x0,y0,Math.max(0,Math.min(eye.w,Math.ceil(x+part[2]*s)+2)-x0),Math.max(0,Math.min(eye.h,Math.ceil(y+part[3]*s)+2)-y0)]
}
interface Sheet{map:T.CanvasTexture,c:CanvasRenderingContext2D,row:number}
const sheet=():Sheet=>{
  const el=document.createElement('canvas'),map=new T.CanvasTexture(el)
  map.minFilter=map.magFilter=T.LinearFilter;map.generateMipmaps=false;map.premultiplyAlpha=true
  return {map,c:el.getContext('2d')!,row:0}
}
// Chrome collects what is drawn on a canvas until somebody looks at it. One point of
// its corner, drawn onto itself, is enough of a look.
const send=(c:CanvasRenderingContext2D)=>c.drawImage(c.canvas,0,0,1,1,0,0,1,1)
export class Figure{
  // One for when he stands behind the rail, with the row for his paws, one for after.
  private sheets=[sheet(),sheet()]
  private map={value:this.sheets[0].map as T.Texture};private size={value:new T.Vector4(1,1,1,1)}
  private body=this.quad();private hands=this.quad()
  readonly meshes=[this.body,this.hands]
  private rows=new Rows()
  constructor(){for(const {c} of this.sheets)this.rows.serve(c)}
  private quad(){
    const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{figure:this.map,size:this.size,to:{value:new T.Vector4()},row:{value:0}},
      vertexShader:`varying vec2 at;uniform vec4 size,to;uniform float row;void main(){vec2 k=vec2(uv.x,1.-uv.y)*to.zw;
        at=vec2(k.x,size.w-row-k.y)/size.zw;gl_Position=vec4((to.xy+k)/size.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`,
      fragmentShader:'varying vec2 at;uniform sampler2D figure;void main(){gl_FragColor=texture2D(figure,at);}',
      depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}))
    m.frustumCulled=false;m.renderOrder=7
    return m
  }
  get maps(){return this.sheets.map(s=>s.map)}
  get sheet(){return this.map.value}
  // Everything he is painted with is used once before he is seen, a little in every
  // picture: otherwise his first one would take ten times as long.
  *rehearse(r:T.WebGLRenderer,w:number,h:number,art:WitnessArt,seen:()=>boolean):Generator<void>{
    const {c}=this.sheets[0],moments=[22.6,26.2].map(t=>filmTime(t,w/h)),{size,orbit}=rig(ascent(w,h,moments[0]))
    // As large as he will be, because Chrome keeps the size a painting was first sent in.
    const use=(picture:CanvasImageSource,scale:number)=>{
      const wide=54*scale*size
      c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.drawImage(picture,0,0,54,54,0,0,wide,wide);send(c)
    }
    use(source(art.witness),820/1024);yield
    use(source(art.paw),pawSheet.span/pawSheet.tile);yield
    yield* this.rows.cut(art.coat,coatSheet.tile,row=>use(row,coatSheet.span/coatSheet.tile))
    yield* this.rows.cut(art.portrait,portraitSheet.tile,row=>use(row,portraitSheet.span/portraitSheet.tile*mix(.674,.57,smooth(.055,.698,orbit))))
    for(const film of moments){
      if(seen())return
      this.paint(ascent(w,h,film),1,film,film,art);send((this.sheet.image as HTMLCanvasElement).getContext('2d')!)
      // The card is still painting. Whoever wants the sheet now has to wait for it.
      for(let i=0;i<4;i++)yield
      if(seen())return
      r.initTexture(this.sheet);yield
    }
  }
  leave(){this.rows.drop()}
  measure(w:number,h:number){
    const most=[[1,1,0],[1,1,0]]
    for(let t=beats.line-.1;t<=beats.still;t+=.05){
      const eye=ascent(w,h,filmTime(t,w/h)),r=rig(eye),back=behind(eye),a=box(eye,r,him),m=most[back?0:1]
      m[0]=Math.max(m[0],a[2]);m[1]=Math.max(m[1],a[3]);if(back)m[2]=Math.max(m[2],box(eye,r,paws)[3])
    }
    this.sheets.forEach((s,i)=>{s.map.dispose();s.c.canvas.width=most[i][0]+4;s.c.canvas.height=most[i][1]+most[i][2]+4;s.row=most[i][1]+2})
  }
  // Nothing below `last` can be seen, so nothing there has to be painted.
  paint(eye:Ascent,last:number,film:number,time:number,art:WitnessArt){
    const r=rig(eye),back=behind(eye),s=this.sheets[back?0:1],{c}=s,{width,height}=c.canvas,b=box(eye,r,him)
    this.body.visible=r.origin.d>=.03&&b[2]>0&&b[1]<last*eye.h;this.hands.visible=false
    if(!this.body.visible)return
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.clearRect(0,0,width,height)
    const put=(mesh:typeof this.body,[x,y,wide,high]:Box,row:number,draw:()=>void)=>{
      const w=Math.min(wide,width),h=Math.min(high,height-row)
      c.save();c.beginPath();c.rect(0,row,w,h);c.clip()
      c.globalAlpha=smooth(30.15,30.65,film)
      c.translate(r.origin.x-x,r.origin.y-y+row);c.scale(r.size,r.size);draw();c.restore()
      mesh.material.uniforms.to.value.set(x,y,w,h);mesh.material.uniforms.row.value=row
    }
    put(this.body,b,0,()=>witness(c,time,art,0,r))
    this.body.renderOrder=back?4:7
    if(back){this.hands.visible=true;put(this.hands,box(eye,r,paws),s.row,()=>grips(c,r,art.paw))}
    this.size.value.set(eye.w,eye.h,width,height)
    s.map.needsUpdate=true;this.map.value=s.map
  }
  dispose(){this.leave();for(const s of this.sheets)s.map.dispose();for(const m of this.meshes){m.geometry.dispose();m.material.dispose()}}
}
