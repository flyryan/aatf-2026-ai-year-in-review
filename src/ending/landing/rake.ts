import {type C,ease,mix} from '../../overture/paint.ts'
import {Glass,type Texture} from '../../glass/glass.ts'
import {brightness,cues,flashes,lamp,tones} from './times.ts'
import {dotSize,dots,size} from './page.ts'
import {fibres,word,wordBox} from './relief.ts'
import {calm,falls} from './long.ts'
import {placement} from './room.ts'
import {lying} from './hand.ts'

// Light from a burst far away, through the window, almost level with the page.
// Where it falls is the same function as in the room (long.ts), so desk and page
// carry one shadow of one window, and it stands still. A burst changes only how
// much light there is and in which colour. What it is multiplied with is the
// page of the opening, so the paper stays that paper.
const light=/* glsl */`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;
${falls}
uniform vec2 frame,page;uniform mat3 toPage;
uniform sampler2D word,grain;uniform vec4 box;
uniform vec4 shine[3];uniform vec4 marks;uniform vec4 marks2;uniform vec2 to;uniform mat3 book;
uniform float lampOn,dotSize,seen,calm,level,only;uniform vec4 pencil;uniform float unit;
float inside(vec2 p,float soft){
  vec2 a=smoothstep(vec2(-7.-soft,-5.-soft),vec2(-7.+soft,-5.+soft),p),b=1.-smoothstep(page+vec2(12.-soft,19.-soft),page+vec2(12.+soft,19.+soft),p);
  return a.x*a.y*b.x*b.y;
}
// The pencil that lies beside it.
float along(vec2 p){
  vec2 d=(p-pencil.xy)/unit,e=vec2(dot(d,pencil.zw),dot(d,vec2(-pencil.w,pencil.z)));
  return smoothstep(-.6,.6,e.x)*smoothstep(176.6,175.4,e.x)*smoothstep(.7,-.7,abs(e.y)-7.*min(1.,e.x/29.));
}
// Slopes and depth of the word that was written on the page before.
vec3 deep(vec2 p){
  vec2 st=(p-box.xy)/box.zw;
  vec2 e=smoothstep(vec2(0.),vec2(.02),st)*smoothstep(vec2(0.),vec2(.02),1.-st);
  vec3 d=texture(word,clamp(st,0.,1.)).xyz;
  return vec3((d.xy-.5)*2.,d.z)*e.x*e.y;
}
vec3 dent(vec2 p,vec2 at){
  vec2 d=p-at;float r=length(d),s=smoothstep(dotSize*1.12,dotSize*.78,r);
  return vec3(-d/max(r,.01)*smoothstep(dotSize*.5,dotSize*.95,r)*smoothstep(dotSize*1.3,dotSize*.95,r),s);
}
void main(){
  vec2 px=vec2(uv.x*frame.x,(1.-uv.y)*frame.y);
  vec2 p=(toPage*vec3(px,1.)).xy,q=p/page;
  float onPage=step(0.,p.x)*step(0.,p.y)*step(p.x,page.x)*step(p.y,page.y),book1=inside(p,.6);
  vec3 d=deep(p)*onPage;
  // Fibres of the sheet, the felt it was pressed on, and its slow waves.
  vec3 g=texture(grain,p/104.).xyz,f=texture(grain,p.yx/61.+.37).xyz,big=texture(grain,p/353.+.31).xyz;
  vec2 tooth=(g.xy-.5)*.60+(f.yx-.5)*.34+(big.xy-.5)*.5;
  vec2 wave=vec2(sin(p.x*.0121+p.y*.0043+1.3)*.012+sin(p.x*.027-p.y*.011)*.006,sin(p.y*.0147+p.x*.0061)*.014);
  wave.x+=.10*exp(-max(p.x,0.)/17.);
  vec3 dents=dent(p,marks.xy)+dent(p,marks.zw)+dent(p,marks2.xy);
  vec2 wood=vec2((g.x-.5)*.10,(g.y-.5)*.22+(texture(grain,vec2(p.x/900.,p.y/90.)).y-.5)*.5);
  float wax=clamp(dents.z,0.,1.)*onPage;d.xy*=1.-wax;
  const float low=6.2;
  vec2 slope=mix(wood*.8,tooth*.25+wave-dents.xy*.34*wax,onPage);
  float face=1.-dot(slope,to)*low*.62+dot(d.xy,to)*low*seen;
  // The near wall of a furrow keeps the light off its floor.
  float shade=0.;
  for(int j=1;j<4;j++)shade+=max(0.,deep(p).z-deep(p+to*float(j)*1.15).z);
  face-=shade*.40*seen*onPage;
  face=face<1.?exp(-(1.-face)*.92):1.+.95*(1.-exp(-(face-1.)*.9));
  // The book stands on the wood and throws its shadow away from the window.
  float s=0.;
  for(int j=1;j<=5;j++)s+=inside(p+to*30.*float(j)*.2,1.5+float(j))*.2;
  face*=mix(1.-.86*smoothstep(0.,.75,s),1.,book1);
  float open=glassy(desk((book*vec3(p,1.)).xy));
  vec3 burst=vec3(0.);
  for(int i=0;i<3;i++)burst+=shine[i].rgb;
  // Night, and blue. It is dark, but one sees where everything lies.
  vec3 sum=(vec3(.150,.215,.370)*(1.06-.16*clamp(q.y,0.,1.5))+burst*.11)*(1.+.5*tooth.y);
  // The window lies there from the first moment on, by the light of the sky.
  sum+=vec3(.150,.205,.330)*calm*face*open;
  sum+=burst*face*open*1.55;
  vec3 n=normalize(vec3(-(tooth*.55-dents.xy*1.1),1.)),h=normalize(vec3(to,.34)+vec3(0.,0.,1.));
  sum+=burst*wax*pow(max(dot(n,h),0.),38.)*1.3*(open+.05);
  vec3 dark=1.-exp(-sum*1.5);
  // The lamp: its own light is already in the painting. A burst outside only
  // breathes its colour over the side that looks to the window.
  float power=max(burst.r,max(burst.g,burst.b)),side=smoothstep(.62,-.05,q.y+.25*q.x)*(.35+.65*open);
  vec3 lamplit=vec3(1.)-(vec3(1.)-burst/max(power,.001))*min(1.,power)*side*mix(.55,.75,book1);
  color=vec4(mix(vec3(1.),mix(dark,lamplit,lampOn),level*mix(1.,max(book1,along(p)),only)),1.);
}`

export class Rake{
  private word=new Map<string,Texture>()
  private grain?:Texture
  constructor(private glass:Glass){}
  compile(){this.glass.compile('rake',light)}
  *prepare(phone:boolean){
    this.grain??=yield* this.glass.send(yield* fibres(),true)
    const key=String(phone)
    if(!this.word.has(key)){
      this.word.set(key,yield* this.glass.send(yield* word(phone)))
    }
  }
  // The brightest three at this moment. The word shows only in the long light of
  // the willow.
  static lights(t:number){
    const shine=new Array<number>(12).fill(0),{first,clear,fading,gone}=cues.word
    const now=flashes.map(f=>({f,v:brightness(f,t)})).filter(s=>s.v>.002).sort((a,b)=>b.v-a.v).slice(0,3)
    now.forEach(({f,v},i)=>{
      const age=t-f.at,[r,g,b]=f.hold?[1.42,1.04,.47]:tones[f.color],hot=.10+.45*Math.exp(-age*4.5)
      shine.splice(i*4,4,mix(r,1,hot)*v,mix(g,1,hot)*v,mix(b,1,hot)*v,v)
    })
    return {shine,seen:ease(first-.2,clear,t)*(1-ease(fading,gone,t))}
  }
  // `level`: how much of it lies on the canvas, while the camera is on its way.
  // `only`: on page and pencil and nowhere else. The shader keeps to them itself:
  // Chrome leaves a thin line where a canvas is clipped while it plays.
  draw(c:C,w:number,h:number,t:number,toPage:DOMMatrix,phone:boolean,scale:number,level=1,only=false){
    const grain=this.grain,sheet=this.word.get(String(phone))
    if(!grain||!sheet)return
    const W=Math.max(2,Math.round(w*scale)),H=Math.max(2,Math.round(h*scale)),glass=this.glass
    glass.size(W,H)
    const m=toPage,pen=lying(phone),box=wordBox(phone),[pw,ph]=size(phone),d=dots(phone),b=placement(phone,w/h)
    glass.use('rake',{frame:[w,h],page:[pw,ph],toPage:[m.a,m.b,0,m.c,m.d,0,m.e,m.f,1],book:[b.a,b.b,0,b.c,b.d,0,b.e,b.f,1],word:sheet,grain,box:[box.x,box.y,box.w,box.h],
      ...Rake.lights(t),to:towards(b),marks:[...d[0],...d[1]],marks2:[...d[2],0,0],dotSize:dotSize(phone),lampOn:lamp(t),calm:calm(t),level,only:only?1:0,pencil:[pen.x,pen.y,Math.cos(pen.angle),Math.sin(pen.angle)],unit:pen.long/175})
    glass.fill()
    c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='multiply'
    c.drawImage(glass.canvas,0,0,W,H,0,0,w,h)
    c.restore()
  }
}
// The direction towards the window's light, on the page and in its own units:
// from the middle of the page a step along the light, on the desk.
export function towards(book:DOMMatrix){
  const at=(X:number,Y:number)=>{const x=X,y=Y+1.637,z=.5827*x+.8127*y,u=.8127*x-.5827*y;return book.inverse().transformPoint({x:483+1211*u/z,y:44.6+544.95/z})}
  const a=at(.38,-.58),b=at(.38-.0313,-.58+.0625),l=Math.hypot(b.x-a.x,b.y-a.y)
  return [(b.x-a.x)/l,(b.y-a.y)/l] as const
}
