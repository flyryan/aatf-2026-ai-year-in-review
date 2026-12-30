import {ease} from '../../overture/paint.ts'
import paintings from '../../../art/ending/landing/layout.json' with {type:'json'}
import type {Glass,Texture,Uniform} from '../../glass/glass.ts'
import {asleep,brightness,burns,cues,flashes,lamp,sees,snowing,together,tones,screen} from './times.ts'
import {blankOn,type Good} from './supply.ts'
import {parts,sparks} from './window.ts'
import {type Camera,type M3,columns,first,see} from './space.ts'
import {breath,falls,keys,packed,through,throughs} from './through.ts'
import {between,stands,tiles} from './ground.ts'
import {leverHead,levers} from './lever.ts'
import {glows} from './room.ts'

// The whole room, by the lamp and by what comes through the window. Units are
// those of May's painting; the painting covers this much of them.
export const long={x:-760,y:-350,w:2320,h:1305} as const
const glassAt=paintings.panes as unknown as readonly [number,number,number,number]
export const head=/* glsl */`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;
uniform vec2 frame;uniform float lampOn,level,seeing;uniform vec3 shine;
vec2 px(){return vec2(uv.x*frame.x,(1.-uv.y)*frame.y);}
`
const side=2
// How far down the picture over the painting's upper edge may be read; 1 is its lower edge. The glass lies right below it in
// the file, and where the room is small the card reads a small copy of both. So it stops half a pixel of that copy before.
// The shader and the test take the same line.
export const ends='min(.999,1.-.5*exp2(min(copy,3.))/rows)'
// What stands before the desk's back edge as it is painted, along the middle of its ink line and
// from above that edge down: the television with its feet, and the lamp's hinge. The light on
// them is the light on the wall behind them, not the light on the desk.
export const before=[
  [[172,325],[174,350],[177,358.5],[188.5,366],[190.5,380],[194,384.7],[210,393.4],[240,409],[260,418.7],[272,423.6],[284,426.2],[309,423],[309.4,418.2],[345,411.7],
    [390,403.2],[435,394.4],[470,386.8],[481,384.6],[487,386.7],[510.6,382.6],[511.6,377.8],[519.4,376],[522.5,364.5],[532.5,361.4],[542,358.4],[549.5,353.5],[552.6,346],[552.5,290]],
  [[92.5,355],[92.7,373],[93.6,380],[95.7,384.3],[95.9,398.2],[104.3,399.6],[118.6,401.8],[125,400.7],[126.4,398.2],[132.9,397.5],[136.8,393.9],[137.1,389.3],[131.6,380.3],[131.9,375.5],[134.2,369.8],[137.9,355]]
]
// Whether p lies in such an outline. Its edge is soft by a pixel of the painting.
const outline=(at:number[][],i:number)=>{
  const [xs,ys]=[0,1].map(k=>at.map(p=>p[k])),ends=[Math.min(...xs)-1,Math.min(...ys)-1,Math.max(...xs)+1,Math.max(...ys)+1].map(v=>v.toFixed(1)),n=at.length
  return `float outline${i}(vec2 p){
  if(p.x<${ends[0]}||p.y<${ends[1]}||p.x>${ends[2]}||p.y>${ends[3]})return 0.;
  const vec2 at[${n}]=vec2[](${at.map(p=>`vec2(${p.map(v=>v.toFixed(1)).join()})`).join()});
  float near=1e6,out1=1.;
  for(int i=0,j=${n-1};i<${n};j=i++){
    vec2 e=at[j]-at[i],w=p-at[i],b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);near=min(near,dot(b,b));
    bvec3 c=bvec3(p.y>=at[i].y,p.y<at[j].y,e.x*w.y>e.y*w.x);if(all(c)||all(not(c)))out1=-out1;
  }
  return 1.-smoothstep(-.8,.8,out1*sqrt(near));
}
`}
const plate=head+through+falls+breath+leverHead+/* glsl */`
uniform sampler2D lit,night,panes,tube,above,floor1;uniform vec3 stool,byNight,byLamp;uniform float stoolDeep,bare;uniform vec4 upper;uniform vec4 world,pane,tubeBox;uniform vec4 burst[2];uniform vec4 hue[2];uniform float calm;uniform vec4 shows,halo[4];uniform mat3 under;uniform vec3 screen,outside;uniform vec2 snow;
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
${before.map(outline).join('')}float standing(vec2 p){return max(${before.map((_,i)=>`outline${i}(p)`).join()});}
float within(vec2 g){vec2 i=step(vec2(0.),g)*step(g,vec2(1.));return i.x*i.y;}
// What stands in the room gets the colour where it looks towards the window.
vec3 coloured(vec3 n,float how){
  float ink=dot(n,vec3(.3,.59,.11)),power=max(shine.r,max(shine.g,shine.b));vec3 tone=shine/max(power,.001);
  return mix(n,ink*1.5*tone+n*.35,min(.82,power*.72)*how*(.30+.70*smoothstep(.06,.34,ink)));
}
// The stool on the floor. Its painted legs are held where the seat is, so the floor is taken
// where their feet stand: as many metres to the right and away from us as they are apart.
float left1(vec2 m,vec3 which){
  const vec2 n=vec2(${tiles.map(v=>v.toFixed(1)).join()});vec2 q=clamp(vec2(m.x,-m.y)/${side.toFixed(1)}+.5,.004,.996);
  vec2 a=vec2(mod(which.x,n.x),floor(which.x/n.x)),b=vec2(mod(which.y,n.x),floor(which.y/n.x));
  return mix(textureLod(floor1,(a+q)/n,0.).r,textureLod(floor1,(b+q)/n,0.).r,which.z);
}
void main(){
  vec2 at=px(),p=seen(at),real=p,st;
  st=(p-world.xy)/world.zw;
  vec3 L=look(lit,st,world.zw).rgb,N=look(night,st,world.zw).rgb;
  // The lever on the lamp's foot. Right at the end of an if the card can't tell how fine to read, and one saw a short upright
  // line there. So the if ends a few pixels beside its square, where nothing is drawn any more.
  {vec2 far=abs(p-leverBox.xy-leverBox.zw*.5)-leverBox.zw*.5;float out1=max(far.x,far.y);if(out1<12.){vec3 l=withLever(L,p,0.),n=withLever(N,p,1.);if(out1<0.){L=l;N=n;}}}
  // The window sill ends where the painting ends on the right. Beside it is only wall.
  if(p.x>world.x+world.z-.6&&p.y>402.&&p.y<480.){float v=smoothstep(402.,480.,p.y);vec2 over=vec2(.9995,(402.-world.y)/world.w),low=vec2(.9995,(480.-world.y)/world.w);
    L=mix(textureLod(lit,over,2.).rgb,textureLod(lit,low,2.).rgb,v);N=mix(textureLod(night,over,2.).rgb,textureLod(night,low,2.).rgb,v);}
  // Below the painting the floor goes on, without the brush strokes that its last row happens to have.
  if(p.y>world.y+world.w-150.&&p.x>228.){float v=smoothstep(-150.,10.,p.y-world.y-world.w);vec2 low=vec2(max(st.x,(340.-world.x)/world.z),.97);
    L=mix(L,textureLod(lit,low,6.5).rgb,v);N=mix(N,textureLod(night,low,6.5).rgb,v);}
  vec2 g=(p-pane.xy)/pane.zw,open=look(panes,g,pane.zw).rg*within(g);
  // Over the painting's upper edge the window goes on until its frame closes. That picture has the glass below itself.
  {vec2 a=(p-upper.xy)/upper.zw,h=vec2(1.,.5),all=vec2(textureSize(above,0))*h,ax=dFdx(a)*all,ay=dFdy(a)*all;
    float copy=ceil(.5*log2(max(max(dot(ax,ax),dot(ay,ay)),1.))),rows=all.y;
    vec3 more=look(above,vec2(a.x,clamp(a.y,.001,${ends}))*h,upper.zw*2.).rgb;vec2 glass=look(above,vec2(a.x,clamp(a.y,.002,.998))*h+vec2(0.,.5),upper.zw*2.).rg;
    if(p.y<world.y&&p.x>upper.x){L=N=more;open=glass;}}
  // What stool and body keep from the floor: below the desk's edge and the foot of the wall,
  // on both sides of the desk's near leg.
  float ground=p.x>150.?smoothstep(210.,216.,p.x)*step(max(530.-.3033*(p.x-700.),752.+.4806*(p.x-1080.)),p.y):
    (1.-smoothstep(101.,104.,p.x))*smoothstep(796.,799.,p.y+.368*(p.x-105.));
  if(stoolDeep>0.&&ground>0.){
    vec2 q=(upright(at,stoolDeep)-stool.xy)/stool.z;float far1=.8205/max(.58+q.y,.2);
    vec2 m=vec2(q.x*far1,(far1-1.)*2.35);
    if(max(abs(m.x),abs(m.y))<1.){if(lampOn<1.)N*=mix(1.,left1(m,byNight),ground);if(lampOn>0.)L*=mix(1.,left1(m,byLamp),ground);}
  }
  float moon=dot(N,vec3(.3,.59,.11));
  N*=mix(seeing,1.,open.g);
  vec3 c=N,far=vec3(0.);
  // Roofs and snow behind the glass, and the sky itself: a burst lights them by lamp and by night.
  if(open.g>.001){
    float ink=dot(N,vec3(.3,.59,.11)),sky=open.r,glass=open.g;
    far+=N*shine*(glass-sky)*(.55+1.3*smoothstep(.12,.5,ink));
    for(int i=0;i<2;i++){
      if(burst[i].w<=0.)continue;
      vec2 e=(p-burst[i].xy)/burst[i].z;float r=length(e);
      vec2 s=(e-vec2(.10*hue[i].w,-.03*hue[i].w))/(.42+.32*hue[i].w);
      float bright=exp(-hue[i].w*11.);
      far+=mix(hue[i].rgb,vec3(1.),.55)*sky*bright*(1.5*exp(-r*r*70.)+.55*exp(-r*r*9.));
      float puff=noise(s*2.1+burst[i].xy)*.6+noise(s*4.7+3.)*.4,smoke=smoothstep(1.,.1,length(s)+1.1*(puff-.5));
      far+=hue[i].rgb*burst[i].w*sky*(.30*exp(-r*r*.9)+.10*exp(-r*.8)+.20*smoke);
    }
  }
  if(lampOn<.999){
    float ink=dot(N,vec3(.3,.59,.11)),glass=open.g;
    c=coloured(N,1.-glass);
    // The desk. Its own wood under the light, not the blue of the night.
    vec2 d=onDesk(p);float on=step(-.79,d.y)*step(d.y,-.004)*step(d.x,1.62)*step(44.6,p.y);
    float lies=smoothstep(-.93,-.64,d.y)*step(d.y,-.004)*step(d.x,1.62)*step(44.6,p.y);
    if(on>0.){float desk=1.-standing(p);on*=desk;lies*=desk;}
    float patch1=on>0.?glassy(d)*on:0.;
    vec3 wood=max(N-vec3(0.,.012,.035),0.)*vec3(1.55,1.20,.98)+ink*vec3(.42,.33,.26);
    vec3 more=wood*patch1*(.62+.38*exp(min(d.x-1.62,0.)*.8))*(shine*1.75+vec3(.26,.37,.66)*calm)+wood*lies*screen*min(2.4,1.15*tubelit(d));c=1.-(1.-c)*exp(-more*1.25);
    // What stands round the tube: its own frame, the wall, the lamp's arm.
    {vec2 e=(p-vec2(405.,225.))/vec2(250.,210.);c+=N*screen*(1.-on)*(1.-glass)*1.5*exp(-dot(e,e)*1.3);}
    c+=far;
  }
  // By the lamp too, a burst breathes over the desk. Round it, over what looks to the window:
  // the night's own picture knows that, for its light comes from there.
  if(lampOn>.001&&max(outside.r,max(outside.g,outside.b))>.002){
    vec2 d=onDesk(p);float on=step(-.79,d.y)*step(d.y,-.004)*step(d.x,1.62)*step(44.6,p.y);
    float there=1.2*smoothstep(.04,.30,moon)*(1.-open.g);
    if(on>0.)there=mix((.10+.90*glassy(d)*past(vec3(d,0.)))*lampless(d),there,standing(p));
    L=L*takes(outside,there,dot(L,vec3(.3,.59,.11)))+far;
  }
  c=mix(c,L,lampOn);
  // The snow of the picture at the window, seen from the desk: smaller, and it falls on.
  if(snow.x>0.&&open.g>.001)for(int i=0;i<3;i++){
    float z=1.+float(i)*.5,k=float(i)*17.3;
    vec2 q=vec2(p.x/1025.+.02*sin(snow.y*.6+k)+.008*snow.y/z,p.y/1025.-snow.y*(.040+.013*float(i)))*(32./z)+k;
    vec2 id=floor(q),f=fract(q)-.5,o=vec2(hash(id+k),hash(id+k+9.))-.5;
    float on=step(1.-.34*snow.x,hash(id+3.7)),r=.045+.05*hash(id+5.);
    c+=(vec3(.34,.42,.58)+shine*.7)*on*smoothstep(r,r*.25,length(f-o*.7))*open.g*.62;
  }
  // What the tube shows, while the camera is on its way.
  if(shows.x>0.){
    vec2 m=p-vec2(399.,220.),e=(m/shows.yz+vec2(399.,220.)-tubeBox.xy)/tubeBox.zw;vec4 k=look(tube,e,tubeBox.zw)*within(e);
    // Pressed into a line, it is read from a small copy, and there it would reach past the glass.
    k*=shows.x*mix(1.,1.-smoothstep(118.,121.,abs(m.x)/shows.y),smoothstep(.5,.15,shows.z));c=c*(1.-k.a)+k.rgb;
    // The line that is left of it, and then a point.
    if(shows.w>0.){float r=length(vec2(max(0.,abs(m.x)-100.*shows.y),m.y));c+=shows.w*(vec3(.80,.93,1.)*1.4*exp(-r*r*.30)+vec3(.20,.42,.75)*.55*exp(-r*r*.012));}
  }
  // The tube's light round it, as the room draws it while the camera stands.
  if(halo[0].z>0.){
    float q=2.*length((p-halo[0].xy)/halo[0].zw);vec4 g=q<1.?mix(halo[1],halo[2],q):mix(halo[2],halo[3],min(1.,q-1.));
    c=1.-(1.-c)*(1.-g.rgb*g.a);
  }
  // Where the painting ends the light ends too.
  c=mix(c,c*.40+vec3(.008,.014,.027),smoothstep(world.y+350.,world.y-330.,p.y));
  // The floor and the desk's leg go on downwards, and it gets darker slowly.
  c=mix(c*(1.+.10*(noise(p*vec2(.006,.011))-.5)*smoothstep(900.,1000.,p.y)),vec3(.020,.031,.056),.90*smoothstep(690.,1480.,p.y));
  // The desk as the opening paints it lies under it and shows through, as far as that
  // picture goes and nothing stands on the desk there.
  float gives=0.;
  if(level<1.){vec3 q=under*vec3(at,1.);vec2 u=q.xy/q.z,soft=max(fwidth(u),vec2(1e-6)),i=clamp(min(u,1.-u)/soft+.5,0.,1.);
    i.y=min(clamp((1.-u.y)/soft.y+.5,0.,1.),smoothstep(-.16,-.01,u.y));
    // What stands on the painted desk is never clear: the lamp's foot, and the keyboard.
    vec2 foot=(real-vec2(118.,437.))/vec2(84.,37.),k=onDesk(real)-vec2(${keys.x.toFixed(4)},${keys.y.toFixed(4)});
    float free=mix(smoothstep(.96,1.10,length(foot))*(1.-step(abs(k.x),${(keys.w/2+.012).toFixed(4)})*step(abs(k.y),${(keys.d/2+.018).toFixed(4)})*onTop),1.,bare);
    // And that picture goes on where the desk ends, until the view has tipped.
    gives=max(onTop*free,below)*i.x*i.y*step(0.,q.z)*step(max(abs(u.x-.5),abs(u.y-.5)),1.);}
  color=vec4(c,1.)*mix(1.,level,gives);
}`
const spark=/* glsl */`#version 300 es
precision highp float;
in vec2 at,px;in vec4 tint;in float tip;out vec4 color;
${through}
uniform sampler2D panes;uniform vec4 pane;
void main(){
  float x=max(0.,at.x-tint.w),r=length(vec2(x,at.y)),end=length(at-vec2(tint.w,0.));
  float line=exp(-r*r*1.5)+.15*exp(-r*r*.17)+tip*(1.4*exp(-end*end*.55)+.22*exp(-end*end*.09));
  vec2 g=(seen(px)-pane.xy)/pane.zw;
  color=vec4(tint.rgb*line*texture(panes,g).r*step(0.,g.x)*step(g.x,1.)*step(g.y,1.),0.);
}`
const art={lit:'room',night:'room-night',panes:'sky',above:'above',floor1:'floor',lever1:'lever'} as const
// Where the picture of the window's upper end lies (above.py).
const upper=[690,-1010,900,660] as const
export type Art=keyof typeof art
const of=(v:string)=>'ending/landing/'+v+'.webp'
export const roomFiles=Object.fromEntries(Object.entries(art).map(([k,v])=>[k,of(v)])) as Record<Art,string>

// From when to when each is seen. By day the room is only there until he has switched
// the lamp off.
const uses=(name:Art)=>[[0,name==='lit'?cues.lampOff+.6:cues.end]] as const
// Where a burst stands in the window, and how wide it opens. They all hang in one part
// of the sky, where their light comes from.
export const inWindow=(i:number)=>{const f=flashes[i];return {x:1130+(f.x-.5)*330,y:f.hold?-60:-20,r:150*(.45+.55*f.size)}}
// All bursts together, as light in the room.
export function shining(t:number){
  const sum=[0,0,0]
  for(const f of flashes){const v=brightness(f,t);if(v>.002)tones[f.color].forEach((c,i)=>{sum[i]+=c*v})}
  return sum
}
// The window's own quiet blue, as soon as the eye is used to the dark.
export const calm=(t:number)=>(1-lamp(t))*ease(cues.lampOff,cues.lampOff+1.1,t)
// What room and he have in common: the camera and the light.
export const shared=(w:number,h:number,t:number,camera:Camera,flies:boolean,level:number):Record<string,Uniform>=>({frame:[w,h],...throughs(camera,flies),lampOn:lamp(t),seeing:sees(t),level,shine:shining(t),screen:screen(t)})
export class Long{
  readonly programs=['plate','spark'] as const
  readonly at={} as Partial<Record<Art,Texture>>
  private clear?:Texture
  // The tube with its picture, as the camera sees it from its first place.
  tube?:{picture:Texture,box:readonly number[]}
  // Whether its light round it is drawn here too.
  shines=false
  // How far the view has tipped onto the page: there the desk of the opening has no lamp and no keyboard.
  bare=0
  constructor(readonly glass:Glass){}
  compile(star:string){this.glass.compile('plate',plate);this.glass.compile('spark',spark,star)}
  goods(pictures:Record<string,HTMLImageElement>):Good[]{
    const {glass,at}=this;this.clear=blankOn(glass)
    return (Object.keys(roomFiles) as Art[]).map(name=>({uses:uses(name),*bring(){at[name]=yield* glass.send(pictures[name])},drop(){glass.gl.deleteTexture(at[name]?.texture??null);delete at[name]}}))
  }
  // `level`: how much of the painted desk covers the one of the opening that is there
  // already; `under` is the way from the frame to that one's picture.
  room(w:number,h:number,t:number,camera:Camera,flies:boolean,bodies:Parameters<typeof packed>[0]=[],level=1,under:M3=[1,0,0,0,1,0,0,0,1]){
    const {glass}=this,at={lit:this.clear!,night:this.clear!,panes:this.clear!,above:this.clear!,floor1:this.clear!,lever1:this.clear!,...this.at},all=shared(w,h,t,camera,flies,level),k=camera.f/first.f
    const now=flashes.map((f,i)=>({f,i,age:t-f.at})).filter(s=>s.age>=0&&s.age<6+(s.f.hold??0)).sort((a,b)=>brightness(b.f,t)-brightness(a.f,t)).slice(0,2)
    const burst=new Array<number>(8).fill(0),hue=new Array<number>(8).fill(0)
    now.forEach(({f,i,age},j)=>{const p=inWindow(i);burst.splice(j*4,4,p.x,p.y,p.r,Math.max(brightness(f,t),.0001));hue.splice(j*4,4,...tones[f.color],Math.min(4,age))})
    const {tube}=this,stool=stands(t,w,h)
    glass.use('plate',{...all,lit:at.lit,night:at.night,panes:at.panes,above:at.above,upper,floor1:at.floor1,lever1:at.lever1,...levers(t),stool,stoolDeep:this.at.floor1?first.f/stool[2]:0,byNight:between(t,'night'),byLamp:between(t,'lamp'),...(tube?{tube:tube.picture,tubeBox:tube.box}:{}),shows:tube?asleep(t)??[1,1,1,0]:[0,1,1,0],halo:this.shines?halo(t):new Array<number>(16).fill(0),bare:this.bare,world:[long.x,long.y,long.w,long.h],pane:glassAt,burst,hue,calm:calm(t),under:columns(under),outside:together(t),...packed(bodies),snow:[snowing(t),t]});glass.fill(level<1?'over':'none')
    if(lamp(t)<.99||t<cues.lampOff)for(const [i,f] of flashes.entries()){
      const age=t-f.at
      if(age<-.95||age>4.8+(f.hold??0)||(t<cues.lampOff&&t<f.at-.95))continue
      // It is far away: what counts is the direction.
      const p=inWindow(i),[X,Y]=see(camera,away(p.x,p.y)),kind=f.color==='gold'?1:f.color==='rose'?2:0
      // The willow stands in the sky and burns: its age waits.
      const count=age<0?1:kind===1?74:78
      glass.use('spark',{...all,pane:glassAt,panes:at.panes,centre:[X/h,Y/h],size:p.r*k/h,kind,seed:i*3.71+1,count,hue:sparks[f.color],age:age<0?age+.95:burns(f,t)+.05,rising:age<0?1:0,thin:Math.min(1,.62*k*1080/h)})
      glass.many(count*parts)
    }
  }
}
// The tube's light (room.ts) for the shader: where, how wide and high, and its three colours.
function halo(t:number){
  const one=glows(t)[0];if(!one)return new Array<number>(16).fill(0)
  const [much,x,y,rx,ry,...colors]=one
  return [x,y,rx,ry,...colors.flatMap(k=>[1,3,5,7].map(i=>parseInt(k.slice(i,i+2),16)/255*(i===7?much:1)))]
}
// A place in the painted sky, a kilometre off.
function away(x:number,y:number){
  const a=(x-first.x)/first.f,b=(first.y-y)/first.f,s=Math.sin(first.heading),k=Math.cos(first.heading)
  return [first.at[0]+1e3*(s+a*k),first.at[1]+1e3*(k-a*s),first.at[2]+1e3*b] as const
}
