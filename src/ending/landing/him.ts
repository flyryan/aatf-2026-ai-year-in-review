import type {Glass,Texture} from '../../glass/glass.ts'
import {upright} from '../shape.ts'
import {aside,cels,far,home,jointed,makesRoom,moves,seat,seenAs,stand,type Pose,type Seat} from './seat.ts'
import {blankOn,type Good} from './supply.ts'
import {Nets,type Light} from './nets.ts'
import {first,type Camera} from './space.ts'
import {cues} from './times.ts'
import {head,shared} from './long.ts'
import {through,throughs} from './through.ts'

// Skunky is a cel: a drawing that stands upright in the room, as deep as his stool. Where he
// moves, the drawing is a new one in every picture (nets.ts); at the end, when he only sits, it
// is one painting, and head and tail turn in it.
const body=head+through+/* glsl */`
uniform sampler2D day,dark;uniform vec4 rect;uniform vec2 seat;uniform vec3 place;uniform float deep,leans,stool;uniform vec3 screen;uniform vec2 give;uniform vec4 joint;uniform vec3 part;uniform vec4 fence[4];uniform vec4 tail;
// How far apart two neighbours lie in the drawing. Asked for once, before anything is cut.
vec2 gx,gy;
vec4 take(sampler2D from,vec2 q){vec2 e=(q+seat-rect.xy)/rect.zw,i=step(vec2(0.),e)*step(e,vec2(1.));return textureGrad(from,e,gx,gy)*i.x*i.y;}
bool fenced(vec2 p){
  bool is=false;vec2 a=fence[3].zw;
  for(int i=0;i<8;i++){vec2 b=i%2==0?fence[i/2].xy:fence[i/2].zw;if((a.y>p.y)!=(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)is=!is;a=b;}
  return is;
}
bool gone=false,swings=false;
// He without his tail, and behind him the tail.
vec4 cel(sampler2D from,vec2 q,vec2 s){vec4 a=gone?vec4(0.):take(from,q);return swings?a+take(from,s)*(1.-a.a):a;}
void main(){
  vec2 q=(upright(px(),deep)-place.xy)/place.z;
  // He leans back for the camera: twelve degrees from the hip, the stool as far as the picture is wide.
  if(leans>0.){
    q.x-=stool*leans;float a=.2094*leans*smoothstep(30.,-60.,q.y),s=sin(a),k=cos(a);
    q=vec2(k*q.x+s*q.y,k*q.y-s*q.x);
  }
  // The stool is wood. From the seat upwards everything is soft.
  float up=max(0.,-q.y-70.);
  q.x-=give.y*(up+.0007*up*up);
  up=up/(1.+give.x);q.y=q.y<-70.?-70.-up:q.y;
  q.x*=1.+give.x*.55*smoothstep(0.,160.,up);
  // The head turns about its joint: from there to its end the drawing goes along more and
  // more, and what lies beside it stays.
  if(part.y!=0.){
    vec2 P=joint.xy,E=joint.zw-P,d=q-P;float s=dot(d,E)/dot(E,E),far=length(d-E*clamp(s,0.,1.))/part.x;
    float a=part.y*smoothstep(0.,part.z,s)*(1.-smoothstep(.72,1.,far)),m=sin(a),k=cos(a);
    q=P+vec2(k*d.x+m*d.y,k*d.y-m*d.x);
  }
  gx=dFdx(q)/rect.zw;gy=dFdy(q)/rect.zw;
  vec2 s=q;
  if(tail.w!=0.){
    vec2 d=q-tail.xy;float a=tail.w*smoothstep(0.,1.,length(d)/tail.z),m=sin(a),k=cos(a);
    s=tail.xy+vec2(k*d.x+m*d.y,k*d.y-m*d.x);gone=fenced(q);swings=fenced(s);
  }
  vec4 a=cel(day,q,s),b=cel(dark,q,s);b.rgb*=seeing;
  // For the edges below: which of the two one sees here.
  if(gone||swings&&take(dark,q).a<.5)q=swings?s:vec2(-1e5);
  float ink=dot(b.rgb,vec3(.3,.59,.11));
  // The window is on the right: colour sits on that side of him, most of all where his
  // outline looks out of it. He is nearer to it than anything on the desk.
  vec2 here=place.xy+q*place.z,out1=normalize(vec2(1150.,-40.)-here),in1=vec2(405.,235.)-here;float far1=length(in1);in1/=max(far1,1.);
  float edge=b.a-.55*take(dark,q+out1*5.).a-.45*take(dark,q+out1*13.).a;
  float front=smoothstep(-190.,95.,q.x+.10*q.y+20.);
  float power=max(shine.r,max(shine.g,shine.b));vec3 tone=mix(shine/max(power,.001),vec3(1.),.24);
  b.rgb=mix(b.rgb,ink*1.42*tone+b.rgb*.24,min(.92,power*1.05)*(.16+.84*front)*(.30+.70*smoothstep(.03,.30,ink)))+shine*(b.a*.030*front+.62*max(0.,edge)*front);
  // The tube is on his other side: snout, chest and paws.
  float glow=max(screen.r,max(screen.g,screen.b));
  if(glow>.002){
    float near=1.5/(1.+far1*far1/36000.),rim=max(0.,b.a-.55*take(dark,q+in1*5.).a-.45*take(dark,q+in1*14.).a),side=smoothstep(105.,-95.,q.x-.12*q.y-20.);
    vec3 hue1=mix(screen/glow,vec3(1.),.10);float gets=1.-exp(-glow*near*1.35);
    b.rgb=mix(b.rgb,ink*1.50*hue1+b.rgb*.30,gets*side*(.25+.75*smoothstep(.03,.30,ink)))+screen*near*(b.a*.020*side+.60*rim);
  }
  color=mix(b,a,lampOn)*level;
}`
export type Files=Pose|`${Pose}-night`|Page
// The three stretches in which he moves: at the keyboard with the pencil, and from there to the page; from the window to the
// lamp, its lever, and round to the window; and back to the keyboard.
export const ways={slides:moves[0],pulls:moves[1],returns:moves[2]}
type Way=keyof typeof ways
// The parts under which one saw the next one on the sheet (nets.ts), a light line on the floor and dark specks on the seat: the
// stool, and his body where it sits on it. All others are read as ever, or the edges in his face would get livelier.
export const apart:Record<Way,readonly number[]>={slides:[3],pulls:[89,343,383],returns:[]}
// The part that is his right paw on the keys (press in eve.ts).
const on={slides:1} as Partial<Record<Way,number>>
const of=(v:string)=>'ending/landing/'+v+'.webp',names=Object.keys(ways) as Way[]
// The longest has a second page: some phones take no picture with a side of more than 4096.
export const pages=['slides','pulls','pulls-2','returns'] as const,pagesOf=(n:Way)=>pages.filter(p=>p.startsWith(n))
type Page=typeof pages[number]
export const himFiles={...Object.fromEntries(Object.entries(cels).flatMap(([k,c])=>[...(c.night==='only'?[]:[[k,of(c.file??k)]]),...(c.night?[[k+'-night',of((c.file??k)+'-night')]]:[])])),...Object.fromEntries(pages.map(n=>[n,of(n)]))} as Record<Files,string>
// The nets that go with the three sheets.
export const himNets=names.map(n=>`ending/landing/${n}.bin`)
type Target=Texture&{into:WebGLFramebuffer}
// So much of him lies round the front of the stool's seat, in the units of the room's painting.
const round=[-700,-1080,1400,1420] as const
// The light on his edges is looked for so far beside each point.
const beside=16
export class Him{
  readonly programs=['body','piece','ink'] as const
  lever?:Texture
  private at={} as Partial<Record<Files,Texture>>
  private clear?:Texture
  private nets={} as Record<Way,Nets>
  private targets?:{w:number,h:number,day:Target,dark:Target,masks:Target}
  constructor(readonly glass:Glass){}
  compile(early=false){
    this.glass.compile('body',body);Nets.compile(this.glass)
    for(const n of names)this.nets[n]=new Nets(this.glass,himNets[names.indexOf(n)],apart[n],on[n],early?500*names.indexOf(n):0)
  }
  goods(pictures:Record<string,HTMLImageElement>):Good[]{
    const {glass,at,nets}=this;this.clear=blankOn(glass)
    return [...names.map(n=>({uses:[ways[n]],bring:()=>this.brings(n,pagesOf(n).map(p=>pictures[p])),drop:()=>{nets[n].drop();if(!names.some(k=>nets[k].here))this.leaves()}})),
      ...(Object.keys(himFiles) as Files[]).filter(name=>!pages.includes(name as Page)).map(name=>({uses:seenAs[name as Pose]??[],*bring(){at[name]=yield* glass.send(pictures[name])},drop(){glass.gl.deleteTexture(at[name]?.texture??null);delete at[name]}}))]
  }
  private *brings(n:Way,sheets:HTMLImageElement[]){yield* this.nets[n].bring(sheets);this.into()}
  // Every program and every picture he is drawn into, once, before the film needs them.
  proof(){Nets.proof(this.glass,this.into().dark.into,this.clear??=blankOn(this.glass));this.glass.gl.viewport(0,0,this.glass.canvas.width,this.glass.canvas.height)}
  draw(w:number,h:number,t:number,camera:Camera,flies:boolean,low:boolean){
    const way=names.find(n=>t>=ways[n][0]&&t<ways[n][1])
    if(way&&this.nets[way].here)this.bends(this.nets[way],w,h,t,camera,flies,low);else this.rests(w,h,t,camera,flies,low)
  }
  private rests(w:number,h:number,t:number,camera:Camera,flies:boolean,low:boolean){
    const s=seat(t,low),{glass,at}=this,clear=this.clear!
    const cel=cels[s.pose],on=seatOn(s),day=at[s.pose],dark=at[`${s.pose}-night`]??day??clear
    glass.use('body',{...shared(w,h,t,camera,flies,1),day:day??dark,dark,rect:cel.rect,seat:cel.seat,place:[on.x,on.y,on.s],deep:on.deep,leans:low?0:aside(t),stool:makesRoom(w/h,t>cues.rise[0]),give:[s.squash,s.lean],...jointed(s,cel)})
    glass.fill('over')
  }
  private bends(nets:Nets,w:number,h:number,t:number,camera:Camera,flies:boolean,low:boolean){
    const {glass}=this,{gl}=glass,clear=this.clear!,tall=upright(w,h),X=glass.canvas.width,Y=glass.canvas.height,is=(l:Light)=>nets.shows(tall,l,t)
    const [x,y,scale,deep]=nets.seat(tall,is('dark')?'dark':'day',t),{day,dark,masks}=this.into(),W=X+128,H=Y+128,leans=low?0:aside(t),stool=makesRoom(w/h,t>cues.rise[0])
    // What of him is in the picture. While the camera stands, every pixel of that is one of the canvas.
    let [x0,y0,wide,high]=round as readonly number[]
    if(!flies){const k=camera.f/first.f*X/w,m=camera.f/first.f*Y/h;x0=first.x-camera.x/camera.f*first.f-64/k-x;y0=first.y-camera.y/camera.f*first.f-64/m-y;wide=W/k;high=H/m}
    else{
      const some=sight(w,h,camera,deep).map(([a,b])=>{
        let q=[a-x,b-y]
        if(leans>0){const p=q[0]-stool*leans,u=Math.min(1,Math.max(0,(30-q[1])/90)),r=.2094*leans*u*u*(3-2*u),s=Math.sin(r),k=Math.cos(r);q=[k*p+s*q[1],k*q[1]-s*p]}
        return q
      }),lo=[0,1].map(i=>Math.max(round[i],Math.min(...some.map(q=>q[i]))-beside)),hi=[0,1].map(i=>Math.min(round[i]+round[i+2],Math.max(...some.map(q=>q[i]))+beside))
      if(!some.length||lo[0]>=hi[0]||lo[1]>=hi[1])return
      ;[x0,y0]=lo;wide=hi[0]-lo[0];high=hi[1]-lo[1]
    }
    const lies=[2*scale/wide,-2*scale/high,-2*x0/wide-1,1+2*y0/high] as const,fine=scale*Math.min(W/wide,H/high)
    gl.viewport(0,0,W,H)
    for(const l of ['day','dark'] as const)if(is(l))nets.draw(tall,l,t,{day,dark}[l].into,masks,lies,fine,this.lever??clear)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,X,Y)
    const by=is('dark')?dark:day
    // The pictures lie in the card's memory with their lowest row first.
    glass.use('body',{...shared(w,h,t,camera,flies,1),day:is('day')?day:by,dark:by,rect:[x0,y0+high,wide,-high],seat:[0,0],place:[x,y,1],deep,leans,stool,give:[0,0],joint:still,part:unturned,fence:none,tail:[0,0,1,0]})
    glass.fill('over')
  }
  private into(){
    const w=this.glass.canvas.width+128,h=this.glass.canvas.height+128
    if(this.targets?.w===w&&this.targets.h===h)return this.targets
    const {gl}=this.glass,make=():Target=>{
      const texture=gl.createTexture()!,into=gl.createFramebuffer()!
      gl.bindTexture(gl.TEXTURE_2D,texture);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h)
      for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
      for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR)
      gl.bindFramebuffer(gl.FRAMEBUFFER,into);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      return {texture,into}
    }
    this.leaves();return this.targets={w,h,day:make(),dark:make(),masks:make()}
  }
  private leaves(){
    const {gl}=this.glass
    if(this.targets)for(const k of ['day','dark','masks'] as const){gl.deleteTexture(this.targets[k].texture);gl.deleteFramebuffer(this.targets[k].into)}
    this.targets=undefined
  }
}
const still=[0,0,1,0],unturned=[1,0,1],none=new Array<number>(16).fill(0)
// Where on his drawing's plane a flying camera looks: points of the frame, in the units of the painting (through.ts, upright).
function sight(w:number,h:number,c:Camera,deep:number){
  const out:[number,number][]=[],{stands,across,down,ahead}=throughs(c,true),S=Math.sin(first.heading),K=Math.cos(first.heading),n=12
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
    const u=(w*i/n-c.x)/c.f,v=(h*j/n-c.y)/c.f,d=[0,1,2].map(k=>ahead[k]+across[k]*u+down[k]*v),k=d[0]*S+d[1]*K
    if(k<.05)continue
    const go=(deep-((stands[0]-first.at[0])*S+(stands[1]-first.at[1])*K))/k,q=[0,1,2].map(m=>stands[m]+d[m]*go-first.at[m]),z=Math.max(q[0]*S+q[1]*K,.02)
    out.push([first.x+first.f*(q[0]*K-q[1]*S)/z,first.y-first.f*q[2]/z])
  }
  return out
}
// The front of the stool's seat, where all drawings of him are held. `s`: how much larger
// he is there than where the drawing was made.
export function seatOn({X,Y,pose}:Pick<Seat,'X'|'Y'|'pose'>){
  const here=stand(X,Y),made=stand(home(pose),far(pose)),[x,y]=cels[pose].seat
  return {x:x+here.x-made.x,y:y+here.y-made.y,s:here.s/made.s,deep:here.deep}
}
