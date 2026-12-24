import {type C,ease,mix} from '../../overture/paint.ts'
import {rand,sat} from '../../stage/math.ts'
import {Glass,type Texture} from '../../glass/glass.ts'
import {brightness,cues,flashes,tones,type Flash} from './times.ts'

// Skunky at the window. The room is dark, the city is far away, and what
// lights him comes from the sky.
export type WindowArt=Record<'night'|'him'|'lit'|'eyes'|'lids'|'eyeMap'|'panes'|'parts',HTMLImageElement>
type Box={x:number,y:number,s:number}

const common=/* glsl */`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;
uniform vec2 frame;uniform vec3 room;uniform vec4 glow[4];uniform vec4 from[4];
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float cloud(vec2 p){return noise(p)*.55+noise(p*2.1+7.3)*.28+noise(p*4.3+1.7)*.17;}
`
const city=common+/* glsl */`
uniform sampler2D night,panes;uniform float time,snow;uniform vec4 haze[4];
void main(){
  vec2 px=vec2(uv.x,1.-uv.y)*frame,p=(px-room.xy)/room.z;
  vec3 c=texture(night,p).rgb;
  float below=smoothstep(.985,1.06,p.y),glass=texture(panes,p).r,open=texture(panes,p).g;
  c*=1.-.75*below;
  float town=open*(1.-glass),l=dot(c,vec3(.3,.59,.11));
  // Snow and wet roofs: painted light and cool, and only down there.
  float snowy=town*smoothstep(.27,.60,l)*smoothstep(-.02,.08,c.b-c.r);
  vec3 light=vec3(0.),sky=vec3(0.);
  for(int i=0;i<4;i++){
    if(glow[i].a<=0.)continue;
    vec2 d=(px-from[i].xy)/frame.y;float r=length(d),age=from[i].z,R=from[i].w;
    // The smoke hangs where the shell broke, drifts off with the wind and is
    // lit from its inside.
    vec2 s=(d-vec2(.012*age,-.004*age))/(R*(.34+.30*age));
    float puff=cloud(s*1.9+from[i].xy*.013+vec2(0.,age*.12)),wall=smoothstep(1.,.1,length(s)+1.1*(puff-.5));
    sky+=glow[i].rgb*(.085*exp(-r*4.6));
    // The shell breaks: in its first picture it is all light.
    float hot=r/R;sky+=mix(glow[i].rgb,vec3(glow[i].a),.55)*exp(-age*11.)*(3.2*exp(-hot*hot*70.)+.9*exp(-hot*hot*9.));
    // It outlives the light by seconds: the city shines on it from below.
    float body=wall*(.15+1.05*puff)*exp(-dot(s,s)*1.7)*smoothstep(.05,.5,age);
    sky+=body*(.62*glow[i].rgb+haze[i].rgb*haze[i].a);
    light+=glow[i].rgb*exp(-r*1.5);
    // What stands under the burst answers most.
    float column=exp(-d.x*d.x/(R*R*5.8));
    sky+=glow[i].rgb*(snowy*.52*(.22+.78*column)+town*.05*column)/max(glass,.35)*(1.-glass);
    // Frame, sill and wall inside: an edge of colour on the window's side.
    c+=c*glow[i].rgb*(1.-open)*(.10+1.5*exp(-r*2.4))*1.6;
  }
  c*=mix(.42,1.,open);
  c+=sky*open;
  // First flakes, small and far, then a few near the pane.
  if(snow>0.)for(int i=0;i<4;i++){
    float z=1.+float(i)*.62,k=float(i)*17.3;
    vec2 q=vec2(px.x/frame.y+.03*sin(time*.6+k)-.012*time/z,px.y/frame.y-time*(.052+.018*float(i)))*(19./z)+k;
    vec2 id=floor(q),f=fract(q)-.5,o=vec2(hash(id+k),hash(id+k+9.))-.5;
    float on=step(1.-.34*snow,hash(id+3.7)),r=.045+.05*hash(id+5.);
    c+=(vec3(.34,.42,.58)+light*.7)*on*smoothstep(r,r*.25,length(f-o*.7))*open*.62;
  }
  color=vec4(c,1.);
}`

// One quad for every star, placed by the graphics card. All of it follows from
// the age of the burst, so a seek shows what playing would have shown.
export const parts=9
// Burning salts are purer than the light that they leave in a room.
export const sparks={green:[.20,1,.50],gold:[1,.60,.16],rose:[1,.22,.38]} as const
export const starVertex=/* glsl */`#version 300 es
precision highp float;
in vec2 corner;out vec2 at;out vec4 tint;out vec2 px;out float tip;
uniform vec2 frame,centre;uniform float age,size,kind,seed,count,rising,thin;uniform vec3 hue;
const float parts=${parts}.;
float h(float n){return fract(sin(n*12.9898+seed*4.137)*43758.5453);}
// Air slows every star, then it only falls.
vec2 path(vec3 v,float t,float drag,float fall){float e=(1.-exp(-drag*t))/drag;return v.xy*e+vec2(.0035*t*t,fall*(t-e)/drag);}
void main(){
  float id=float(gl_InstanceID),i=floor(id/parts),k=id-i*parts;vec2 a,b;float width,shine,tail=1.;vec3 c=hue;
  if(rising>0.){
    // The shell on its way up: a thread of light that leans and slows.
    float q=age/.95,u0=clamp(q-.10*(parts-k)/parts,0.,1.),u1=clamp(q-.10*(parts-k-1.)/parts,0.,1.);
    vec2 foot=centre+vec2(size*.22*sin(seed),size*2.1);
    float e0=1.-pow(1.-u0,1.9),e1=1.-pow(1.-u1,1.9);
    a=mix(foot,centre,e0)+vec2(.0025*sin(u0*17.),0.);b=mix(foot,centre,e1)+vec2(.0025*sin(u1*17.),0.);
    width=.0013;shine=.55*(1.-smoothstep(.75,1.,q))*smoothstep(0.,.08,q)*pow((k+1.)/parts,2.);c=vec3(1.,.74,.42);
  }else{
    // Even on a sphere, a little disturbed.
    float z=1.-2.*(i+.5)/count,r=sqrt(1.-z*z),phi=i*2.39996+h(i)*.5;
    vec3 v=vec3(cos(phi)*r,z,sin(phi)*r)*(.90+.18*h(i+7.));
    float drag=2.5,fall=.075,life=1.75,long1=.34;
    if(kind>1.5){drag=2.2;fall=.055;life=1.6;long1=.26;if(h(i+11.)<.24){v*=.40;c=mix(hue,vec3(1.,.8,.45),.9);}}
    else if(kind>.5){drag=1.35;fall=.165;life=3.3;long1=1.25;v.y-=.10;}
    life*=.74+.42*h(i+3.);
    // Some burn on: last sparks that sink through the smoke.
    float ember=step(h(i+23.),.30)*step(kind,2.5)*(kind>.5&&kind<1.5?0.:1.);
    life*=1.+1.15*ember;fall*=1.+.5*ember;
    vec3 w=v*size*drag*1.04;
    float back=long1*min(1.,age/long1),t0=max(0.,age-back*(parts-k)/parts),t1=max(0.,age-back*(parts-k-1.)/parts);
    a=centre+path(w,t0,drag,fall);b=centre+path(w,t1,drag,fall);
    float q=(k+1.)/parts;
    shine=smoothstep(0.,.04,age)*(1.-smoothstep(life*.5,life,age))*(1.+2.2*exp(-age*7.));
    // Trails cool behind their stars; those of the willow glitter while they fall.
    if(kind>.5&&kind<1.5){
      float glitter=.45+.9*h(i*3.1+k+floor(t1*17.+h(i)*9.));
      shine*=mix(.10,1.,q*q)*mix(glitter,1.,q*q*q);
      c=mix(vec3(1.,.36,.08),c,smoothstep(0.,.85,q)*(1.-.55*smoothstep(1.,3.,age)));
    }else shine*=1.25*pow(q,1.9);
    float late=smoothstep(life*.45,life*.85,age);
    shine*=mix(1.,.3+1.3*step(.5,h(i+floor(age*20.)*1.7)),late*.7);
    c=mix(c,vec3(1.,.95,.86),(exp(-age*4.5)*.8)*q);
    c=mix(c,vec3(1.,.56,.24),ember*smoothstep(.9,1.9,age)*.75);
    width=.00185*(1.-.4*smoothstep(.3,1.8,age))*(.55+.45*q)*(kind>.5&&kind<1.5?.82:1.);
  }
  width*=thin;
  vec2 along=b-a;float l=length(along);vec2 d=l>1e-5?along/l:vec2(1.,0.),n=vec2(-d.y,d.x);
  tip=step(parts-1.5,k)*(rising>0.?.4:1.);
  // Only the last part has a round head, or every joint would show as a bead.
  float head=step(parts-1.5,k),soft=width*5.,cap=soft*head;
  vec2 q2=mix(a,b+d*cap,corner.x)+n*(corner.y*2.-1.)*soft;
  at=vec2(corner.x*(l+cap),(corner.y*2.-1.)*soft)/width;
  tint=vec4(c*shine,l/width);
  px=q2*frame.y;
  gl_Position=vec4(px.x/frame.x*2.-1.,1.-px.y/frame.y*2.,0.,1.);
}`
const star=/* glsl */`#version 300 es
precision highp float;
in vec2 at,px;in vec4 tint;in float tip;out vec4 color;
uniform sampler2D panes;uniform vec3 room;
void main(){
  float x=max(0.,at.x-tint.w),r=length(vec2(x,at.y));
  float end=length(at-vec2(tint.w,0.));
  float line=exp(-r*r*1.5)+.15*exp(-r*r*.17)+tip*(1.4*exp(-end*end*.55)+.22*exp(-end*end*.09));
  color=vec4(tint.rgb*line*texture(panes,(px-room.xy)/room.z).r,0.);
}`

const skunk=common+/* glsl */`
uniform sampler2D him,key,eyes,lids,eyeMap,panes,parts;
uniform vec3 place;uniform vec4 pose;uniform vec4 pose2;uniform vec2 iris;uniform float blink,mirror,strength;
const vec4 cut=vec4(.21875,.234375,.421875,.4453125);
vec2 turn(vec2 p,vec2 c,float a,float w){a*=w;vec2 d=p-c;float s=sin(a),k=cos(a);return c+vec2(k*d.x-s*d.y,s*d.x+k*d.y);}
float box(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return 1.-smoothstep(.55,1.,length(d));}
// From a place in the frame back to the painting: each part by its own weight.
vec2 back(vec2 p){
  float breath=pose.x,nod=pose.y,tail=pose.z,quiff=pose.w,ear=pose2.x,scarf=pose2.y,lean=pose2.z;
  vec3 w=texture(parts,p).rgb;                      // head, near ear, tail
  float ends=texture(key,p).b;
  p=turn(p,vec2(.70,.90),-tail,w.b);
  float up=smoothstep(.92,.52,p.y)*(1.-.8*w.b);
  p.y+=breath*.0058*up;p.x+=(p.x-.42)*-breath*.011*box(p,vec2(.40,.74),vec2(.26,.20));
  p.x-=lean*up;
  p=turn(p,vec2(.47,.56),-nod,w.r);
  p=turn(p,vec2(.525,.325),-ear,w.g);
  float top=smoothstep(.215,.09,p.y)*smoothstep(.20,.27,p.x)*(1.-smoothstep(.49,.53,p.x));
  p.x-=quiff*top*.020;p.y-=abs(quiff)*top*.003;
  p.y-=scarf*.011*ends;p.x-=scarf*.003*ends;
  return p;
}
vec4 skin(vec2 q){
  vec4 c=texture(him,q);c.rgb/=max(c.a,.004);
  // Asked for here, outside of the branch: at its border the card can't tell how
  // fast a place moves, takes the smallest copy and draws a grey line.
  vec2 grow=1./(cut.zw-cut.xy),e=(q-cut.xy)*grow,qx=dFdx(q),qy=dFdy(q),ex=qx*grow,ey=qy*grow;
  if(all(greaterThan(e,vec2(0.)))&&all(lessThan(e,vec2(1.)))){
    vec4 m=textureGrad(eyeMap,e,ex,ey);                       // opening, iris, lids
    vec3 white=textureGrad(eyes,e,ex,ey).rgb,o=c.rgb;
    vec2 s=e-iris*grow;vec4 n=textureGrad(eyeMap,s,ex,ey);
    vec3 painted=textureGrad(him,q-iris,qx,qy).rgb;
    // At night his irises are nearly black, but for the fine line of gold.
    painted*=mix(.50,1.,smoothstep(.52,.80,max(painted.r,max(painted.g,painted.b))));
    // What the lid covered of the iris is dark.
    painted=mix(vec3(.10,.045,.02),painted,smoothstep(.35,.9,n.r));
    vec3 open=mix(white,painted,n.g);
    // Fireworks in his eyes.
    for(int i=0;i<4;i++){
      vec2 g=q-iris-vec2(.3045,.334)-vec2((from[i].x/frame.x-.25)*.03,-.001);
      float ring=length(g)*150.,rays=pow(abs(cos(atan(g.y,g.x)*4.5+from[i].z*.2)),9.),wide1=min(1.,from[i].z*2.2+.15);
      open+=(glow[i].rgb*1.25+.2*glow[i].a)*n.g*(exp(-ring*ring*3.2)+.85*rays*smoothstep(1.25*wide1,.75*wide1,ring)*smoothstep(.1,.5,ring)+.10*exp(-ring*ring*.5));
    }
    float inside=smoothstep(.25,.75,m.r);
    vec3 eye=mix(mix(o,white,smoothstep(.0,.5,m.g)*(1.-inside)),open,inside);
    // The lid comes down over it.
    vec2 l=(q-vec2(.321,.349))/vec2(.044,.0385);float line=mix(-1.25,1.02,min(1.,blink*1.08))+.30*l.x*l.x*(1.-blink*1.6);
    vec3 shut=textureGrad(lids,e,ex,ey).rgb,fold=mix(shut,textureGrad(lids,e-vec2(0.,(blink<.9?.02:0.)),ex,ey).rgb,.5);
    float covered=smoothstep(.07,-.07,l.y-line)*inside;
    vec3 falling=mix(eye,fold,covered);
    falling=mix(falling,vec3(.05,.035,.035),inside*smoothstep(.17,.05,abs(l.y-line))*step(.02,blink));
    c.rgb=mix(falling,mix(o,shut,m.b),smoothstep(.90,.92,blink));
  }
  return c;
}
void main(){
  vec2 px=vec2(uv.x,1.-uv.y)*frame,p=(px-place.xy)/place.z;
  if(mirror>.5)p.x=1.-p.x;
  if(p.x<-.02||p.x>1.02||p.y<-.02||p.y>1.02){color=vec4(0.);return;}
  vec2 q=back(p);
  vec3 light=vec3(0.);float edge=0.;
  for(int i=0;i<4;i++)light+=glow[i].rgb;
  if(mirror>.5){
    // Only a breath of him on the pane.
    vec4 c=texture(him,q,2.);float k=texture(key,q).r;
    // It blinks when he does.
    vec2 grow=1./(cut.zw-cut.xy),e=(q-cut.xy)*grow,ex=dFdx(q)*grow,ey=dFdy(q)*grow;
    if(all(greaterThan(e,vec2(0.)))&&all(lessThan(e,vec2(1.))))c.rgb=mix(c.rgb,textureGrad(lids,e,ex*2.,ey*2.).rgb,textureGrad(eyeMap,e,ex,ey).b*smoothstep(.25,.85,blink));
    vec2 r=(px-room.xy)/room.z;
    color=vec4(c.rgb*(vec3(.30,.38,.52)+light*k*1.5)*strength*texture(panes,r).g,0.);return;
  }
  vec4 c=skin(q);vec2 pass=texture(key,q).rg;float k=pass.r,edge1=pass.g;
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)c.a=0.;
  float power=dot(light,vec3(.3,.5,.2));
  // White fur stays white and black stays black: over the forms goes only a
  // breath of the colour, all of it sits on the edges towards the window.
  // The key drawing already lets the light fall off over him. His tail keeps
  // its white stripe in any light.
  float side=smoothstep(1.15,.30,q.x+.10*q.y);
  vec3 calm=vec3(.275,.325,.445)*(.56+.44*k)*(.72+.28*side);
  vec3 pale=mix(vec3(power),light,.66);
  vec3 lit=c.rgb*(calm+pale*pow(k,1.6)*side*1.02);
  lit+=(light*1.18+vec3(power)*.18)*edge1*(.45+.55*c.rgb/max(.25,max(c.r,max(c.g,c.b))));
  lit+=vec3(.16,.22,.36)*edge1*.56;
  // He sinks into the dark at the lower edge of the frame.
  lit*=1.-.42*smoothstep(.74,.94,q.y);
  color=vec4(1.-exp(-lit*1.42),1.)*c.a;
}`

export class Window{
  readonly programs=['city','star','skunk'] as const
  private at={} as Record<keyof WindowArt,Texture>
  constructor(private glass:Glass){}
  compile(){
    this.glass.compile('city',city);this.glass.compile('star',star,starVertex);this.glass.compile('skunk',skunk)
  }
  *prepare(art:WindowArt){
    for(const name of ['night','him','lit','eyes','lids','eyeMap','panes','parts'] as const)this.at[name]=yield* this.glass.send(art[name])
  }
  private shot(w:number,h:number,t:number){
    const phone=w/h<1.01,u=(t-cues.window)/(cues.lampOn-cues.window),push=ease(-.4,1.3,u)
    let him:Box,room:Box
    if(phone){
      const s=w*1.2,k=1+.045*push
      him={s:s*k,x:w*.52-s*k*.46,y:h*1.002-s*k*.875}
      const S=Math.max(h*1.02,w*2.1),K=1+.018*push
      room={s:S*K,x:w*.5-S*K*.40,y:h*.545-S*K*.70}
    }else{
      const s=Math.min(h*1.17,w*.76),k=1+.04*push
      him={s:s*k,x:Math.min(w*.655,w-s*.50)-s*k*.50,y:h*1.004-s*k*.875}
      const S=Math.max(w*1.03,h*1.62),K=1+.014*push
      room={s:S*K,x:w*.485-S*K*.487,y:h*.80-S*K*.70}
    }
    return {phone,him,room}
  }
  // Where a burst stands: over the roofs, beside his head.
  private sky(f:Flash,w:number,h:number,room:Box,phone:boolean){
    const wide=[[.30,.45],[.30,.45],[.30,.45],[.32,.45],[.315,.405],[.235,.43],[.295,.385]],tall=[[.4,.4],[.4,.4],[.4,.4],[.36,.42],[.35,.385],[.265,.41],[.338,.37]]
    const [x,high]=(phone?tall:wide)[flashes.indexOf(f)]
    return [(room.x+room.s*x)/h,(room.y+room.s*high)/h] as const
  }
  private reach=(f:Flash,phone:boolean)=>(phone?.135:.225)*(.45+.55*f.size)
  draw(c:C,w:number,h:number,t:number,low:boolean){
    const glass=this.glass,scale=Math.min(1,2200/Math.max(w,h)),W=Math.round(w*scale),H=Math.round(h*scale)
    glass.size(W,H)
    const {phone,him,room}=this.shot(w,h,t),T=this.at,frame=[w,h]
    const now=flashes.map(f=>({f,v:brightness(f,t),age:t-f.at})).filter(s=>s.age>=0&&s.age<6).sort((a,b)=>a.age-b.age).slice(0,4)
    const glow=new Array<number>(16).fill(0),from=new Array<number>(16).fill(0),haze=new Array<number>(16).fill(0)
    now.forEach(({f,v,age},i)=>{
      const [x,y]=this.sky(f,w,h,room,phone),[r,g,b]=tones[f.color]
      glow.splice(i*4,4,r*v,g*v,b*v,Math.max(v,1e-5))
      const hang=.27*f.size*ease(.2,.9,age)*Math.exp(-Math.max(0,age-.9)/2.6)*(1-ease(4.4,6,age))
      haze.splice(i*4,4,mix(.52,r,.42),mix(.60,g,.42),mix(.86,b,.42),hang);from.splice(i*4,4,x*h,y*h,t-f.at,this.reach(f,phone))
    })
    const shared={frame,room:[room.x,room.y,room.s],glow,from}
    glass.use('city',{...shared,haze,night:T.night,panes:T.panes,time:t,snow:ease(38.6,42,t)});glass.fill()
    for(const [i,f] of flashes.entries()){
      const age=t-f.at
      if(age<-.95||age>4.8)continue
      const [x,y]=this.sky(f,w,h,room,phone),size=this.reach(f,phone)
      const kind=f.color==='gold'?1:f.color==='rose'?2:0,count=age<0?1:kind===1?Math.round(58+34*f.size):Math.round(70+22*f.size)
      glass.use('star',{frame,room:shared.room,panes:T.panes,centre:[x,y],size,kind,seed:i*3.71+1,count,hue:sparks[f.color],age:age<0?age+.95:age+.05,rising:age<0?1:0,thin:w<h?.58:1})
      glass.many(count*parts)
    }
    const a=this.acting(t,low)
    const body={...shared,him:T.him,key:T.lit,eyes:T.eyes,lids:T.lids,eyeMap:T.eyeMap,panes:T.panes,parts:T.parts,...a}
    const echo=him.s*.6
    glass.use('skunk',{...body,mirror:1,strength:.040,place:[(phone?w*.27:w*.235)-echo*.55,(phone?h*.42:h*.47)-echo*.3,echo]});glass.fill('add')
    glass.use('skunk',{...body,mirror:0,strength:1,place:[him.x,him.y,him.s]});glass.fill('over')
    c.drawImage(glass.canvas,0,0,W,H,0,0,w,h)
  }
  private acting(t:number,low:boolean){
    const s=low?0:1,up=ease(cues.looksUp-.06,cues.looksUp+.95,t),ready=ease(cues.looksUp-.34,cues.looksUp-.08,t)*(1-up)
    // Every burst: ears first, then the eyes.
    let ear=0,start=0,side=0
    for(const f of flashes){
      const age=t-f.at
      if(age<0||age>3)continue
      ear+=f.size*Math.exp(-age*2.6)*Math.sin(Math.min(1,age/.16)*Math.PI*.5)
      start+=f.size*Math.exp(-age*3)*ease(0,.22,age)
      side+=f.x*ease(.12,.4,age)*(1-ease(1.5,2.6,age))
    }
    const breath=Math.sin((t-35.2)*Math.PI*2/3.6)
    // From the roofs up into the sky.
    const iris=[mix(.0035,0,up)+.0014*side+.0005*Math.sin(t*1.9)*s,mix(.0135,0,up)+.0022*ready-.0010*start]
    let blink=0
    for(const at of [36.62,40.02]){const u=(t-at)/.27;if(u>0&&u<1)blink=Math.max(blink,u<.36?ease(0,.36,u):1-ease(.48,1,u))}
    return {
      pose:[breath*s,mix(-.062,0,up)-.012*ready+.006*breath*s+.006*start,.013*Math.sin(t*.93)*s+.005*Math.sin(t*2.3+1)*s,(.45*Math.sin(t*1.31)+.3*Math.sin(t*2.17+.6))*s+.5*start],
      pose2:[.050*ear+.014*Math.sin(t*.9+2)*s,(.5*Math.sin(t*1.43)+.3*Math.sin(t*2.9))*s,.004*up+.002*Math.sin(t*.6)*s,0],
      iris,blink:low?0:sat(blink)
    }
  }
}
export {rand}
