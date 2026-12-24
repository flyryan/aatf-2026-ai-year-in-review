import {type C,ease} from '../../overture/paint.ts'
import {source} from '../../overture/plates.ts'
import sit from '../../../art/ending/landing/sit.json' with {type:'json'}
import {Glass,type Texture,type Uniform} from '../../glass/glass.ts'
import {brightness,cues,flashes,lamp,tones} from './times.ts'
import {blink,seat,stand,type Pose,type Seat} from './seat.ts'
import {parts,sparks} from './window.ts'

// The whole room, by the lamp and by what comes through the window. Units are
// those of May's painting; the painting covers this much of them.
export const long={x:-760,y:-260,w:2160,h:1215} as const
const glassAt=[-700,-260,715] as const

// The light of the bursts on anything that lies level on the desk. A place in
// the picture becomes a place on the desk, in metres; from there one looks back
// along the light to the window's wall and sees whether glass is there or a bar.
// The bursts are far away and always in the same part of the sky, so nothing in
// here knows about time: the shadow of the window can't move.
export const falls=/* glsl */`
vec2 desk(vec2 p){float s=544.95/max(p.y-44.6,1.),u=(p.x-483.)/1211.;return vec2(0.,-1.637)+s*(vec2(.5827,.8127)+u*vec2(.8127,-.5827));}
float glassy(vec2 d){
  float go=max(0.,-d.y)/.8942,x=d.x-.4478*go,z=.404*go,s=.0045+.0135*go;
  float in1=smoothstep(-.22-s,-.22+s,x)*(1.-smoothstep(.27-s,.27+s,x))*smoothstep(.02-s,.02+s,z)*(1.-smoothstep(1.3-s,1.3+s,z));
  vec3 bar=vec3(x+.048,x-.143,z-.66);
  vec3 dark=smoothstep(vec3(.0135+s),vec3(.0135-s*.8),abs(bar));
  return in1*(1.-dark.x)*(1.-dark.y)*(1.-dark.z);
}`
const head=/* glsl */`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;
uniform vec2 frame;uniform mat3 toRoom;uniform float lampOn,level;uniform vec3 shine;
vec2 room(){return (toRoom*vec3(uv.x*frame.x,(1.-uv.y)*frame.y,1.)).xy;}
`
const plate=head+falls+/* glsl */`
uniform sampler2D lit,night,shade,panes;uniform vec4 world;uniform mat3 sheet;uniform vec3 pane;uniform vec4 burst[2];uniform vec4 hue[2];uniform float calm;
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
  vec2 p=room(),st=(p-world.xy)/world.zw;
  vec3 L=texture(lit,st).rgb,N=texture(night,st).rgb;float sh=texture(shade,st).r;
  vec2 g=(p-pane.xy)/pane.z;vec2 open=texture(panes,g).rg;
  open*=step(0.,g.x)*step(g.x,1.)*step(g.y,1.);
  vec3 c=N;
  if(lampOn<.999){
    float ink=dot(N,vec3(.3,.59,.11)),sky=open.r,glass=open.g,wall=1.-glass;
    // What stands in the room and looks towards the window is painted light and
    // cool there. That is where the colour goes first.
    float power=max(shine.r,max(shine.g,shine.b));vec3 tone=shine/max(power,.001);
    c=mix(c,ink*1.5*tone+N*.35,min(.82,power*.72)*wall*(.30+.70*smoothstep(.06,.34,ink)));
    // The desk. Its own wood under the light, not the blue of the night.
    vec2 d=desk(p);float on=step(-.79,d.y)*step(d.y,-.004)*step(44.6,p.y)*sh;
    float patch1=on>0.?glassy(d)*on:0.;
    vec3 wood=max(N-vec3(0.,.012,.035),0.)*vec3(1.55,1.20,.98)+ink*vec3(.42,.33,.26);
    float falls1=.62+.38*exp(min(d.y,0.)*1.1);
    vec3 more=wood*patch1*falls1*(shine*1.75+vec3(.26,.37,.66)*calm);c=1.-(1.-c)*exp(-more*1.25);
    // Roofs and snow behind the glass, and the sky itself.
    c+=N*shine*(glass-sky)*(.55+1.3*smoothstep(.12,.5,ink));
    for(int i=0;i<2;i++){
      if(burst[i].w<=0.)continue;
      vec2 e=(p-burst[i].xy)/burst[i].z;float r=length(e);
      vec2 s=(e-vec2(.10*hue[i].w,-.03*hue[i].w))/(.42+.32*hue[i].w);
      float bright=exp(-hue[i].w*11.);
      c+=mix(hue[i].rgb,vec3(1.),.55)*sky*bright*(1.5*exp(-r*r*70.)+.55*exp(-r*r*9.));
      float puff=noise(s*2.1+burst[i].xy)*.6+noise(s*4.7+3.)*.4,smoke=smoothstep(1.,.1,length(s)+1.1*(puff-.5));
      c+=hue[i].rgb*burst[i].w*sky*(.30*exp(-r*r*.9)+.10*exp(-r*.8)+.20*smoke);
    }
  }
  c=mix(c,L,lampOn);
  // Where the painting ends the light ends too.
  float over=smoothstep(world.y+260.,world.y-420.,p.y);c=mix(c,c*.40+vec3(.008,.014,.027),over);
  // The desk from above lies under it and shows through. Where its picture ends,
  // the room stays whole: nothing else is behind it there.
  vec2 e=(sheet*vec3(uv.x*frame.x,(1.-uv.y)*frame.y,1.)).xy,soft=fwidth(e);
  vec2 over1=smoothstep(vec2(0.),soft,e)*smoothstep(vec2(0.),soft,1.-e);
  color=vec4(c,1.)*mix(1.,level,over1.x*over1.y);
}`
// One drawing of him on his stool. Parts of it give way, each by its own weight.
const body=head+/* glsl */`
uniform sampler2D day,dark,lid,arms;uniform float throws;uniform vec4 rect,lids;uniform vec3 place;uniform vec4 give,knot;uniform vec2 gap;uniform float shut;
const vec2 seat=vec2(591.9,947.);
vec2 turn(vec2 p,vec2 c,float a){vec2 d=p-c;float s=sin(a),k=cos(a);return c+vec2(k*d.x-s*d.y,s*d.x+k*d.y);}
// Between his back and his tail runs a gap, and it leans.
float behind(vec2 q){return smoothstep(-5.,5.,q.x-mix(gap.x,gap.y,clamp((q.y+450.)/150.,-.2,1.5)));}
vec4 take(sampler2D from,vec2 q){vec2 e=(q+seat-rect.xy)/rect.zw,i=step(vec2(0.),e)*step(e,vec2(1.));return texture(from,e)*i.x*i.y;}
void main(){
  vec2 q=(room()-place.xy)/place.z;
  float squash=give.x,lean=give.y,tail=give.z,nod=give.w;
  // The stool is wood. From the seat upwards everything is soft.
  float up=max(0.,-q.y-70.);
  q.x-=lean*(up+.0007*up*up);
  up=up/(1.+squash);q.y=q.y<-70.?-70.-up:q.y;
  q.x*=1.+squash*.55*smoothstep(0.,160.,up);
  // The tail is a drawing of its own behind him, up to the gap between them.
  vec2 root=vec2(150.,-92.),r=turn(q,root,-tail*smoothstep(20.,300.,length(q-root))*smoothstep(-108.,-150.,q.y));
  q=turn(q,vec2(12.,-548.),-nod*smoothstep(-505.,-640.,q.y));
  // The ends of his bandana hang from the knot and come after everything else.
  vec2 k1=q-knot.xy;float loose=smoothstep(4.,58.,k1.x+.35*k1.y)*(1.-smoothstep(88.,122.,length(k1-vec2(30.,4.))))*(1.-smoothstep(knot.w,knot.w+24.,k1.y));
  q=turn(q,knot.xy,-knot.z*loose);
  vec4 a=take(day,q),b=take(dark,q);float own=1.-behind(q);a*=own;b*=own;
  vec2 l=(q+seat-lids.xy)/lids.zw;vec4 k=texture(lid,l);
  if(shut>0.&&l.x>0.&&l.y>0.&&l.x<1.&&l.y<1.){
    // The lid comes down from above.
    float come=smoothstep(-.12,.0,shut*1.12-l.y*1.02+.02)*k.a;
    vec3 skin=k.rgb/max(k.a,.01);a.rgb=mix(a.rgb,skin*a.a,come);b.rgb=mix(b.rgb,skin*vec3(.80,.905,1.06)*a.a,come);
  }
  float there=behind(r);a+=take(day,r)*there*(1.-a.a);b+=take(dark,r)*there*(1.-b.a);
  float ink=dot(b.rgb,vec3(.3,.59,.11));
  // The window is on his left and behind the page: colour sits on his face, on
  // his arms and along his front, and hardly on his back.
  float front=smoothstep(330.,-170.,q.x-.10*q.y-40.);
  float power=max(shine.r,max(shine.g,shine.b));vec3 tone=mix(shine/max(power,.001),vec3(1.),.30);
  b.rgb=mix(b.rgb,ink*1.02*tone+b.rgb*.26,min(.80,power*.74)*(.22+.78*front)*(.35+.65*smoothstep(.03,.30,ink)))+shine*b.a*.022*front;
  color=mix(b,a,lampOn);
  // Under him what his arms throw on the desk. Its picture is empty at the border.
  color.a+=(1.-color.a)*throws*texture(arms,(room()-vec2(60.,300.))/vec2(700.,500.)).a;
  color*=level;
}`
const spark=/* glsl */`#version 300 es
precision highp float;
in vec2 at,px;in vec4 tint;in float tip;out vec4 color;
uniform sampler2D panes;uniform mat3 toRoom;uniform vec3 pane;
void main(){
  float x=max(0.,at.x-tint.w),r=length(vec2(x,at.y)),end=length(at-vec2(tint.w,0.));
  float line=exp(-r*r*1.5)+.15*exp(-r*r*.17)+tip*(1.4*exp(-end*end*.55)+.22*exp(-end*end*.09));
  vec2 g=((toRoom*vec3(px,1.)).xy-pane.xy)/pane.z;
  color=vec4(tint.rgb*line*texture(panes,g).r*step(0.,g.x)*step(g.x,1.)*step(g.y,1.),0.);
}`
const art={lit:'long',night:'night',shade:'shade',panes:'glass',lid:'sit-lid',
  crouch:'sit-crouch',hop:'sit-hop',back:'sit-back',backNight:'sit-back-night',write:'sit-write',press:'sit-press',pressNight:'sit-press-night',castWrite:'cast-write',castPress:'cast-press'} as const
export type Art=keyof typeof art
export const longFiles=Object.fromEntries(Object.entries(art).map(([k,v])=>[k,'ending/landing/'+v+'.webp'])) as Record<Art,string>
const drawing:Record<Exclude<Pose,'here'>,readonly [Art,Art]>={crouch:['crouch','crouch'],hop:['hop','hop'],write:['write','write'],back:['back','backNight'],press:['press','pressNight']}
// The knot of the bandana, from the front of the seat, and how far down its ends hang.
const knots:Record<Exclude<Pose,'here'>,readonly [number,number,number]>={crouch:[-22,-458,20],hop:[14,-470,20],back:[22,-470,20],write:[36,-566,96],press:[47,-556,96]}
const rects=sit as unknown as Record<string,number[]>

// Where a burst stands in the window, and how wide it opens.
// Upright, the frame shows only the pane beside the wall.
export const inWindow=(i:number,phone=false)=>{const f=flashes[i];return {x:phone?-172+f.x*60:-330+f.x*110,y:f.hold?92:112,r:140*(.45+.55*f.size)}}
// All bursts together, as light in the room.
export function shining(t:number){
  const sum=[0,0,0]
  for(const f of flashes){const v=brightness(f,t);if(v>.002)tones[f.color].forEach((c,i)=>{sum[i]+=c*v})}
  return sum
}
// The window's own quiet blue, as soon as the eye is used to the dark.
export const calm=(t:number)=>(1-lamp(t))*ease(cues.lampOff,cues.lampOff+1.1,t)
export class Long{
  readonly programs=['plate','body','spark'] as const
  private at={} as Record<Art,Texture>
  constructor(private glass:Glass){}
  compile(star:string){this.glass.compile('plate',plate);this.glass.compile('body',body);this.glass.compile('spark',spark,star)}
  *prepare(pictures:Record<Art,HTMLImageElement>){
    for(const name of Object.keys(art) as Art[])this.at[name]=yield* this.glass.send(pictures[name])
  }
  private shared(w:number,h:number,t:number,camera:DOMMatrix,level:number){
    const m=camera.inverse(),scale=Math.min(1,2000/Math.max(w,h)),W=Math.round(w*scale),H=Math.round(h*scale)
    this.glass.size(W,H)
    return {W,H,all:{frame:[w,h],toRoom:[m.a,m.b,0,m.c,m.d,0,m.e,m.f,1],lampOn:lamp(t),level,shine:shining(t)} as Record<string,Uniform>}
  }
  // `sheet`: where the desk from above lies, as a square from 0 to 1.
  room(c:C,w:number,h:number,t:number,camera:DOMMatrix,level=1,sheet=new DOMMatrix()){
    if(level<=0)return
    const {W,H,all}=this.shared(w,h,t,camera,level),{glass,at}=this,k=Math.hypot(camera.a,camera.b)
    const now=flashes.map((f,i)=>({f,i,age:t-f.at})).filter(s=>s.age>=0&&s.age<6).sort((a,b)=>brightness(b.f,t)-brightness(a.f,t)).slice(0,2)
    const burst=new Array<number>(8).fill(0),hue=new Array<number>(8).fill(0)
    now.forEach(({f,i,age},j)=>{const p=inWindow(i,w/h<1.01);burst.splice(j*4,4,p.x,p.y,p.r,Math.max(brightness(f,t),.0001));hue.splice(j*4,4,...tones[f.color],Math.min(4,age))})
    const s=sheet.inverse()
    glass.use('plate',{...all,sheet:[s.a,s.b,0,s.c,s.d,0,s.e,s.f,1],lit:at.lit,night:at.night,shade:at.shade,panes:at.panes,world:[long.x,long.y,long.w,long.h],pane:glassAt,burst,hue,calm:calm(t)});glass.fill()
    if(lamp(t)<.99||t<cues.lampOff)for(const [i,f] of flashes.entries()){
      const age=t-f.at
      if(age<-.95||age>4.8+(f.hold??0)||(t<cues.lampOff&&t<f.at-.95))continue
      const p=inWindow(i,w/h<1.01),q=camera.transformPoint({x:p.x,y:p.y}),kind=f.color==='gold'?1:f.color==='rose'?2:0
      // The willow stands in the sky and burns: its age waits.
      const hangs=f.hold?age<1.15?age:Math.max(1.15+(age-1.15)*.28,age-f.hold+.35):age
      const count=age<0?1:kind===1?74:78
      glass.use('spark',{frame:[w,h],toRoom:all.toRoom,pane:glassAt,panes:at.panes,centre:[q.x/h,q.y/h],size:p.r*k/h,kind,seed:i*3.71+1,count,hue:sparks[f.color],age:age<0?age+.95:hangs+.05,rising:age<0?1:0,thin:Math.min(1,.62*k*1080/h)})
      glass.many(count*parts)
    }
    c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(glass.canvas,0,0,W,H,0,0,w,h);c.restore()
  }
  him(c:C,w:number,h:number,t:number,camera:DOMMatrix,low:boolean,level=1){
    const s=seat(t,low)
    if(s.pose==='here'||level<=0)return
    const {W,H,all}=this.shared(w,h,t,camera,level),{glass,at}=this,[day,dark]=drawing[s.pose],on=seatOn(s)
    glass.clear()
    glass.use('body',{...all,day:at[day],dark:at[dark],lid:at.lid,rect:rects[s.pose],lids:[338,182,136,150],place:[on.x,on.y,on.s],give:[s.squash,s.lean,s.tail,s.nod],knot:[...knots[s.pose].slice(0,2),s.scarf,knots[s.pose][2]],gap:s.pose==='write'||s.pose==='press'?[118,142]:[90,121],shut:s.pose==='press'&&!low?blink(t):0,
      arms:s.pose==='write'?at.castWrite:at.castPress,throws:s.pose==='write'||s.pose==='press'?.55+.45*lamp(t):0})
    glass.fill()
    c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(glass.canvas,0,0,W,H,0,0,w,h);c.restore()
  }
}
// The front of the stool's seat, where all drawings of him are held.
export function seatOn({X,lift}:Pick<Seat,'X'|'lift'>){
  const {x,y,s}=stand(X)
  return {x:x+6.9*s,y:y+76*s-lift*s,s}
}
export {source}
