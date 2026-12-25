import {CanvasTexture,LinearFilter,Matrix3,NoColorSpace,Vector4,type IUniform,type Texture} from 'three'
import type {Kit,Step} from '../station.ts'
import {ease,keys as along,pulse,sheet,windowed,type C} from '../../overture/paint.ts'
import {fore,keys,rear,sleeve} from '../../may/paws.ts'
import {keysInUse,position,weight,type Pose} from '../../may/keyboard.ts'
import {watch} from '../../may/typingFace.ts'
import type {WinterArt} from '../../may/winter.ts'
import {Monitor,box as screen} from './monitor.ts'
import type {Box} from './flat.ts'

// The parts of the finished shot that move, each on a sheet of its own. Paws,
// arms and face are drawn by the film's own code; whatever only shifts, sinks or
// glows is left to the graphics card. A canvas goes there only when what is on it
// has changed.
export interface Skin{of:Box,code:string,uniforms:Record<string,IUniform>}
const boxes={near:[402,375,388,177],far:[499,356,269,116],head:[562,56,336,322],caps:[328,334,405,230],
  // What changes in his face while the head keeps still: in the head's own place, before it is turned.
  eye:[644,178,66,87],mouth:[632,274,90,92],
  // Of his head only this strip above the scarf looks different when the neck bends.
  neck:[590,262,308,116]} as const satisfies Record<string,Box>
// Arms, eye and mouth share one sheet, so that one picture goes to the card.
const shared={near:[0,0],far:[0,179],mouth:[271,179],eye:[363,179]} as const
type Shared=keyof typeof shared
const all:Box=[0,0,429,295]
const board=new Path2D('M276 453 L280 444 L628 364 L640 365 L743 412 L748 420 L746 430 L739 436 L400 544 L389 546 L283 493Z')
const upper=new Path2D('M690 431 Q706 403 743 376 L781 360 L812 439 L792 468 Q758 485 722 517 L655 502 L650 470Z')
// A canvas holds colours multiplied by what they cover: WebKit sends it faster so.
const single=/* glsl */`vec4 one(sampler2D m,vec2 p){vec4 c=texture2D(m,p);return vec4(c.rgb/max(c.a,.002),c.a);}`
const found=(name:Shared)=>{
  const [x,y]=boxes[name],[u,v]=shared[name],n=(a:number)=>a.toFixed(1)
  return `vec4 ${name}(vec2 q){vec2 p=(q+vec2(${n(u-x)},${n(v-y)}))/vec2(${n(all[2])},${n(all[3])});return one(ink,vec2(p.x,1.-p.y));}`
}
const inside=(name:Shared|'neck')=>{const [x,y,w,h]=boxes[name];return `p.x>${x}.8&&p.x<${x+w-1}.2&&p.y>${y}.8&&p.y<${y+h-1}.2`}

export class Page{
  // Drawn on by draw() alone: whatever else is put here, draw() wipes away.
  private readonly c:C
  readonly texture:CanvasTexture
  readonly of:Box
  readonly k:number
  private side?:C
  constructor(of:Box,k:number){
    this.of=of;this.k=k
    this.c=sheet(Math.round(of[2]*k),Math.round(of[3]*k))
    const t=this.texture=new CanvasTexture(this.c.canvas)
    t.colorSpace=NoColorSpace;t.premultiplyAlpha=true;t.generateMipmaps=false;t.minFilter=t.magFilter=LinearFilter
  }
  // All of it, or one part that lies at `at`. It is drawn on a sheet beside and
  // set in as a whole, by whole pixels. Drawn and clipped in place again and again,
  // Chrome's graphics card left hairlines along the clips when the film played:
  // one ran through his eye. After a jump there was none.
  draw(paint:(c:C)=>void,part:Box=this.of,at:readonly [number,number]=[part[0],part[1]]){
    const {c,of:[x,y,w,h]}=this,{width,height}=c.canvas,kx=width/w,ky=height/h
    const l=Math.floor((at[0]-x)*kx),o=Math.floor((at[1]-y)*ky),r=Math.ceil((at[0]-x+part[2])*kx),u=Math.ceil((at[1]-y+part[3])*ky)
    const to=this.beside(r-l,u-o)
    to.save();to.setTransform(1,0,0,1,0,0);to.clearRect(0,0,to.canvas.width,to.canvas.height)
    to.setTransform(kx,0,0,ky,(at[0]-x-part[0])*kx-l,(at[1]-y-part[1])*ky-o);paint(to);to.restore()
    c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(l,o,r-l,u-o)
    c.drawImage(to.canvas,0,0,r-l,u-o,l,o,r-l,u-o);c.restore()
    this.texture.needsUpdate=true
  }
  private beside(w:number,h:number){
    const side=this.side??=sheet(w,h),to=side.canvas
    if(to.width<w||to.height<h){const {width,height}=to;to.width=Math.max(w,width);to.height=Math.max(h,height)}
    return side
  }
  dispose(){this.texture.dispose();this.c.canvas.width=0;if(this.side)this.side.canvas.width=0}
}
// 0: from very near, while the fur grows. 1: the shot. 2: small in the hall.
export type Sharp=0|1|2
// How far his head is turned, and what his eyes do: the numbers of watch() in
// typingFace.ts. `at` takes the turn out again. tests/ending-snow.mjs compares.
export function nod(t:number){
  const down=windowed(t,.812,1.19,4.4,4.86),look=windowed(t,.826,1.06,4.28,4.61)
  const lift=along(t,[[0,0],[4.3,0],[4.55,-.013],[4.88,.037],[5.37,.01],[6.7,.017],[8.32,.034],[10.8,.017]])
  const angle=-.103*down+lift+.006*Math.sin(2.94*t),close=Math.max(...[.936,4.47,5.304,8.78].map(x=>windowed(t,x-.085,x-.019,x+.049,x+.153)))
  const x=769+lift*72,y=336+1.34*Math.sin(t*2.6)+1.72*down,cs=Math.cos(angle),sn=Math.sin(angle)
  const at:[number,number,number,number,number,number]=[cs,-sn,sn,cs,769-cs*x-sn*y,336+sn*x-cs*y]
  return {down,look,close,angle,at}
}
// When Enter is pressed his hands rest and only breathe, a tenth of a unit in a
// twentieth of a second: that is how often they are drawn then. A blink needs all,
// but only for the eye.
const calm=(t:number)=>t<5.05?t:Math.floor(t*20)/20
const beat=(t:number)=>[5.304,8.78].some(x=>t>x-.1&&t<x+.17)?t:calm(t)
// The neck bends in small steps, finer while he nods.
const bow=(t:number)=>{const n=t>.8&&t<1.2||t>4.25&&t<5.45?20:4;return (Math.floor(t*n)+.5)/n}
export class Live{
  readonly skins:Record<'near'|'far'|'head'|'caps'|'screen',Skin>
  private readonly pages:readonly Page[]
  private readonly heads:readonly Page[]
  private readonly necks:readonly Page[]
  private readonly blank=document.createElement('canvas') as unknown as HTMLImageElement
  private last='';private arms='';private eye='';private mouth='';private neck='';private full=false
  private readonly turn={value:new Matrix3()}
  private readonly own
  private readonly art:WinterArt
  private readonly monitor:Monitor
  private readonly plates:{caps:Texture,under:Texture}
  private constructor(art:WinterArt,monitor:Monitor,plates:{caps:Texture,under:Texture},k:number){
    this.art=art;this.monitor=monitor;this.plates=plates
    ;(this.blank as unknown as HTMLCanvasElement).width=2
    this.pages=[1.6,1,.55].map(s=>new Page(all,k*s));this.heads=[1,.55].map(s=>new Page(boxes.head,k*s));this.necks=[1,.55].map(s=>new Page(boxes.neck,k*s))
    const on=(value:unknown):IUniform=>({value}),many=(n:number)=>Array.from({length:n},()=>new Vector4())
    const own=this.own={ink:on(this.pages[0].texture),head:on(this.heads[0].texture),neck:on(this.necks[0].texture),cold:on(0),pressed:on(many(3)),pools:on(many(11))}
    const plain1='uniform sampler2D ink;'+single+'vec4 inkAt(vec2 q,vec2 st){return one(ink,st);}'
    this.skins={
      near:{of:boxes.near,code:'uniform sampler2D ink;'+single+found('near')+'vec4 inkAt(vec2 q,vec2 st){return near(q);}',uniforms:{ink:own.ink}},
      far:{of:boxes.far,code:'uniform sampler2D ink;'+single+found('far')+'vec4 inkAt(vec2 q,vec2 st){return far(q);}',uniforms:{ink:own.ink}},
      screen:{of:screen,code:plain1,uniforms:{ink:on(monitor.flat.map.texture)}},
      // The head turns with the picture of it. Eye and mouth come from the sheet
      // they share with the arms, the cold light at the end from here.
      head:{of:boxes.head,uniforms:{ink:own.ink,head:own.head,neck:own.neck,cold:own.cold,turn:this.turn},
        code:'uniform sampler2D ink;uniform sampler2D head;uniform sampler2D neck;uniform float cold;uniform mat3 turn;'+single+found('eye')+found('mouth')+`vec4 inkAt(vec2 q,vec2 st){
          vec2 p=(turn*vec3(q,1.)).xy;
          if(${inside('eye')})return eye(p);
          vec2 s=(p-vec2(${boxes.head[0]}.,${boxes.head[1]}.))/vec2(${boxes.head[2]}.,${boxes.head[3]}.);
          if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)return vec4(0.);
          vec2 n=(p-vec2(${boxes.neck[0]}.,${boxes.neck[1]}.))/vec2(${boxes.neck[2]}.,${boxes.neck[3]}.);
          vec4 c=${inside('neck')}?one(neck,vec2(n.x,1.-n.y)):one(head,vec2(s.x,1.-s.y));float r=min(1.,length((p-vec2(602.,260.))/vec2(134.,191.)));
          c.rgb=mix(c.rgb,mix(vec3(.6,.808,1.),vec3(.773,.886,1.),r),.148*cold*(1.-r));
          // Where the scarf cuts his chin the neck knows best: the mouth may have
          // been painted before he last bent his head.
          if(${inside('mouth')}){vec4 m=mouth(p);c.rgb=mix(c.rgb,m.rgb,m.a);}
          return c;}`},
      // Keys that sink and the shadows of both paws: keys() and shadow() in paws.ts.
      caps:{of:boxes.caps,uniforms:{insert:on(plates.caps),under:on(plates.under),pressed:own.pressed,pools:own.pools},code:/* glsl */`
        uniform sampler2D insert;uniform sampler2D under;uniform vec4 pressed[3];uniform vec4 pools[11];
        vec2 where(vec2 q){return vec2((q.x-${boxes.caps[0]}.)/${boxes.caps[2]}.,1.-(q.y-${boxes.caps[1]}.)/${boxes.caps[3]}.);}
        float left(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return (d.x*(p.y-a.y)-d.y*(p.x-a.x))/length(d);}
        vec4 lay(vec4 c,vec4 k){return vec4(k.rgb*k.a,k.a)+c*(1.-k.a);}
        vec4 inkAt(vec2 q,vec2 st){
          vec4 c=texture2D(insert,st);c.rgb*=c.a;float inside=texture2D(under,st).a;
          for(int i=0;i<3;i++){
            vec4 k=pressed[i];if(k.w<.005)continue;
            float a=k.z*.5,b=k.z*.136;vec2 o=k.xy;
            vec2 p0=o+vec2(-a-4.,b-3.8),p1=o+vec2(a-4.,-b-3.8),p2=o+vec2(a+5.,-b+3.8),p3=o+vec2(a+5.,-b+7.3),p4=o+vec2(-a+4.,b+7.3);
            float d=min(min(left(q,p0,p1),left(q,p1,p2)),min(left(q,p2,p3),min(left(q,p3,p4),left(q,p4,p0))));
            float on=smoothstep(-.35,.35,d);if(on<=0.)continue;
            vec2 s=q-vec2(0.,1.65*k.w);
            vec3 cap=s.y<o.y-b-4.?vec3(.337,.247,.157):texture2D(under,where(s)).rgb;
            c=lay(c,vec4(cap,on));
          }
          for(int i=0;i<11;i++){
            vec2 d=q-pools[i].xy;bool big=i==0||i==5;
            if(big)d=vec2(d.x*.98723+d.y*.15932,-d.x*.15932+d.y*.98723);
            float r=length(d/pools[i].zw);if(r>=1.)continue;
            vec4 k=big?(r<.5?mix(vec4(.129,.059,.031,.792),vec4(.192,.110,.075,.659),r*2.):mix(vec4(.192,.110,.075,.659),vec4(.125,.078,.071,0.),r*2.-1.)):
              i==10?mix(vec4(.129,.059,.043,.659),vec4(.125,.051,.031,0.),r):mix(vec4(.145,.067,.035,.549),vec4(.137,.055,.031,0.),r);
            c=lay(c,k);
          }
          return vec4(c.rgb/max(c.a,.002),c.a*inside);
        }`}
    }
  }
  static *make(kit:Kit,art:WinterArt):Generator<Step,Live>{
    // As fine as the largest view of the pane needs, and no finer.
    const k=kit.air.size.value.y>1500?2.6:1.75
    const monitor=yield* Monitor.make(kit,art,k*1.15)
    const own:{dispose():void}[]=[monitor];let whole=false
    try{
      const cut=(of:Box,s:number)=>{const c=sheet(of[2]*s,of[3]*s);c.scale(s,s);c.translate(-of[0],-of[1]);return c}
      const a=cut(boxes.caps,2),b=cut(boxes.caps,2),empty=art['empty-keys'];yield 'work'
      a.clip(board);keys(a,-9,empty,[]);yield 'work'
      b.clip(board);b.drawImage(empty,0,0,1000,562.5);yield 'work'
      const caps=yield* kit.send(a.canvas,{color:NoColorSpace});own.push(caps)
      const under=yield* kit.send(b.canvas,{color:NoColorSpace});own.push(under)
      sleeve(art['typing-room']);yield 'work'
      const live=new Live(art,monitor,{caps,under},k);own.splice(0,own.length,live)
      // Every canvas has been on the card once before the film needs it.
      for(const p of live.pages){p.draw(()=>{},boxes.near,shared.near);kit.renderer.initTexture(p.texture);yield 'work'}
      for(const p of live.necks){p.draw(()=>{});kit.renderer.initTexture(p.texture);yield 'work'}
      for(const p of live.heads){p.draw(live.drawn(.24,0));kit.renderer.initTexture(p.texture);yield 'work'}
      whole=true
      return live
    }finally{if(!whole)for(const o of own)o.dispose()}
  }
  // `t` is the hands' own time, as the film counts it. `seen` is whether there is
  // more to see of him than his arms. What is drawn depends on `t` alone, however
  // the film came here.
  frame(t:number,sharp:Sharp,seen:boolean){
    const key=t.toFixed(4)+sharp,{art,own}=this,room=art['typing-room'],page=this.pages[sharp]
    if(key!==this.last){
      this.last=key;this.full=false
      const at=calm(t),arms=at.toFixed(4)+sharp,left=position(at,'left')
      if(arms!==this.arms){
        this.arms=arms
        const right=position(at,'right')
        page.draw(c=>rear(c,right),boxes.far,shared.far)
        page.draw(c=>{fore(c,left);c.clip(upper);c.drawImage(sleeve(room),630,338,195,190)},boxes.near,shared.near)
        this.lie(at,left,right)
      }
      own.ink.value=page.texture
    }
    if(seen&&!this.full){this.full=true;this.monitor.frame(t);this.face(Math.max(t,0),page,sharp)}
  }
  private lie(t:number,left:Pose,right:Pose){
    const pressed=this.own.pressed.value as Vector4[],pools=this.own.pools.value as Vector4[]
    const down=keysInUse.map(k=>({k,f:weight(t,k)})).filter(o=>o.f>=.005).slice(-3)
    pressed.forEach((v,i)=>{
      const o=down[i];if(!o){v.set(0,0,1,0);return}
      const {k,f}=o,space=k.width===115
      v.set(space?533.4:k.width===40?411:k.x,space?464:k.width===40?487:k.y,k.width,f)
    })
    ;[right,left].forEach((p,i)=>{
      const [x,y]=p.joints.wrist
      pools[i*5].set(x-31,y+22-p.press*4,99,32)
      Object.values(p.fingers).forEach((f,j)=>pools[i*5+1+j].set(f.x+3,f.y+5,17,6+3*(1-f.press)))
    })
    pools[10].set(606+left.elbow[0],514+left.elbow[1],114,37)
  }
  // watch() draws the face in place. Its turn is taken out again, so that the
  // same drawing of the head serves until its neck has to bend.
  private face(t:number,page:Page,sharp:Sharp){
    const {own}=this,small=sharp===2?1:0,[a,b,c1,d,e,f]=nod(t).at,cold=(t:number)=>ease(4.5,7.76,t)
    this.turn.value.set(a,c1,e,b,d,f,0,0,1);own.cold.value=cold(calm(t))
    // Each only when what it shows has changed: the eye looks and blinks, the mouth
    // follows the nod. Both are painted for the time that belongs to that change.
    const n1=beat(t),n2=calm(t),{look,close}=nod(n1),key=(...a:number[])=>a.map(x=>x.toFixed(4)).join()+sharp
    const eye=key(look,close,cold(n1),pulse(n1,5,.49)),mouth=key(nod(n2).down,cold(n2)),bent=bow(t),neck=bent+','+small
    if(eye!==this.eye){this.eye=eye;page.draw(this.drawn(n1,cold(n1)),boxes.eye,shared.eye)}
    if(mouth!==this.mouth){this.mouth=mouth;page.draw(this.drawn(n2,cold(n2)),boxes.mouth,shared.mouth)}
    if(neck!==this.neck){this.neck=neck;this.necks[small].draw(this.drawn(bent,0));own.neck.value=this.necks[small].texture;own.head.value=this.heads[small].texture}
  }
  private drawn(t:number,cold:number){return (c:C)=>{c.transform(...nod(t).at);watch(c,t,this.art['typing-room'],this.blank,cold)}}
  dispose(){
    this.monitor.dispose();this.plates.caps.dispose();this.plates.under.dispose()
    for(const p of [...this.pages,...this.heads,...this.necks])p.dispose()
  }
}
