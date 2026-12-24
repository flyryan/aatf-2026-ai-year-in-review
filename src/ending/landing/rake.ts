import {type C,ease,mix} from '../../overture/paint.ts'
import {rand,sat} from '../../stage/math.ts'
import {Glass,type Texture} from './glass.ts'
import {brightness,cues,flashes,lamp,tones} from './times.ts'
import {dotSize,dots,size} from './page.ts'
import {fibres,word,wordBox} from './relief.ts'

// Light from a burst far away, through the window, almost level with the page.
// It lies there as the window itself: a long patch with the shadow of the bars,
// bright on the window's side and lost in the dark on the other. What it is
// multiplied with is the page of the opening, so the paper stays that paper.
const light=/* glsl */`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;
uniform vec2 frame,page;uniform mat3 toPage;
uniform sampler2D word,grain;uniform vec4 box,middle;
uniform vec4 from[3];uniform vec4 shine[3];uniform vec4 marks;uniform vec4 marks2;
uniform float lampOn,dotSize,bars[9];
float inside(vec2 p,float soft){
  vec2 a=smoothstep(vec2(-7.-soft,-5.-soft),vec2(-7.+soft,-5.+soft),p),b=1.-smoothstep(page+vec2(12.-soft,19.-soft),page+vec2(12.+soft,19.+soft),p);
  return a.x*a.y*b.x*b.y;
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
// The window on the desk. l runs away from it, a across it.
float window(vec2 p,vec2 to,float slide,float pane,float cross,float age){
  vec2 d=-to,n=vec2(-d.y,d.x),q=(p-middle.xy)/middle.z;
  float l=dot(q,d)-age*16.,a=dot(q,n)+slide;
  float soft=3.+13.*smoothstep(-420.,520.,l)+5.*age;
  float x=abs(fract(a/pane+.5)-.5)*pane;           // bars along the light
  float up=smoothstep(6.5+soft,6.5-soft*.6,x)*.93;
  float y=abs(l-cross);                                      // and one across it
  float over=smoothstep(12.+soft*2.2,12.-soft,y)*.88;
  float sides=smoothstep(soft,-soft,abs(a)-pane*1.5+4.),end=smoothstep(soft*4.,-soft*4.,l-430.)*smoothstep(-soft*3.,soft*3.,l+640.);
  return sides*end*(1.-max(up,over));
}
void main(){
  vec2 px=vec2(uv.x*frame.x,(1.-uv.y)*frame.y);
  vec2 p=(toPage*vec3(px,1.)).xy,q=p/page;
  float onPage=step(0.,p.x)*step(0.,p.y)*step(p.x,page.x)*step(p.y,page.y),book=inside(p,.6);
  vec3 d=deep(p)*onPage;
  // Fibres of the sheet, the felt it was pressed on, and its slow waves.
  vec3 g=texture(grain,p/104.).xyz,f=texture(grain,p.yx/61.+.37).xyz,big=texture(grain,p/353.+.31).xyz;
  vec2 tooth=(g.xy-.5)*.60+(f.yx-.5)*.34+(big.xy-.5)*.5;
  vec2 wave=vec2(sin(p.x*.0121+p.y*.0043+1.3)*.012+sin(p.x*.027-p.y*.011)*.006,sin(p.y*.0147+p.x*.0061)*.014);
  wave.x+=.10*exp(-p.x/17.);
  vec3 dents=dent(p,marks.xy)+dent(p,marks.zw)+dent(p,marks2.xy);
  vec2 wood=vec2((g.x-.5)*.10,(g.y-.5)*.22+(texture(grain,vec2(p.x/900.,p.y/90.)).y-.5)*.5);
  float wax=clamp(dents.z,0.,1.)*onPage;d.xy*=1.-wax;
  // Night: hardly anything, and blue.
  vec3 sum=vec3(.020,.034,.080)*(1.12-.34*q.y)*(1.+.5*tooth.y);
  for(int i=0;i<3;i++){
    if(shine[i].w<=0.)continue;
    vec2 to=normalize(from[i].xy);float age=from[i].z,seen=from[i].w,low=6.2;
    float l=dot((p-middle.xy)/middle.z,-to);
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
    face*=mix(1.-.86*smoothstep(0.,.75,s),1.,book);
    float falls=exp(-max(0.,l+430.)/560.)*1.22*(1.-.55*smoothstep(120.,480.,l));
    float open=window(p,to,bars[i*3],bars[i*3+1],bars[i*3+2],age);
    vec3 burst=shine[i].rgb;
    sum+=burst*face*falls*(open*.92+.018);
    vec3 n=normalize(vec3(-(tooth*.55-dents.xy*1.1),1.)),h=normalize(vec3(to,.34)+vec3(0.,0.,1.));
    sum+=burst*wax*pow(max(dot(n,h),0.),38.)*1.3*(open+.05)*falls;
  }
  vec3 dark=1.-exp(-sum*1.5);
  // The lamp: its own light is already in the painting.
  color=vec4(mix(dark,vec3(1.),lampOn),1.);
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
  // The brightest three at this moment, and how they stand to the page.
  static lights(t:number){
    const from=new Array<number>(12).fill(0),shine=new Array<number>(12).fill(0),bars=new Array<number>(9).fill(0)
    const now=flashes.map(f=>({f,v:brightness(f,t)})).filter(s=>s.v>.002).sort((a,b)=>b.v-a.v).slice(0,3)
    now.forEach(({f,v},i)=>{
      // The willow stands still, so its light does: the word lies whole in one
      // wide pane. It burns closer to the window, and that makes the panes large.
      const since=t-f.at,after=Math.max(0,since-(f.hold??0)),still=f.hold!==undefined,age=still?.3*(1-Math.exp(-since/.3))+.6*after*after/(after+.6):since
      // Sparks spread and sink. The light swings with them, and so do the bars.
      const a=-.93+f.x*.62+.05*age
      // Last year's word shows only at the height of a burst, and best in the
      // second one. A viewer should doubt the first time.
      const peak=ease(.42,.82,v/f.size),once=still?1:f.at<31?.30:f.at<33?.40:.06
      from.splice(i*4,4,Math.sin(a),-Math.cos(a),age,peak*once)
      const [r,g,b]=still?[1.42,1.04,.47]:tones[f.color],hot=.12+.5*Math.exp(-age*4.5)
      shine.splice(i*4,4,mix(r,1,hot)*v,mix(g,1,hot)*v,mix(b,1,hot)*v,v)
      bars.splice(i*3,3,still?229+20*(age-.3):f.x*210+(f.x<0?-1:1)*(18*age+10*Math.sin(age*1.3)),still?470:158,still?275:58)
    })
    return {from,shine,bars}
  }
  // Colour of the light in the room, for whoever stands in it.
  draw(c:C,w:number,h:number,t:number,toPage:DOMMatrix,phone:boolean,scale:number){
    const grain=this.grain,sheet=this.word.get(String(phone))
    if(!grain||!sheet)return
    const W=Math.max(2,Math.round(w*scale)),H=Math.max(2,Math.round(h*scale)),glass=this.glass
    glass.size(W,H)
    const m=toPage,box=wordBox(phone),[pw,ph]=size(phone),d=dots(phone)
    const {from,shine,bars}=Rake.lights(t)
    glass.use('rake',{frame:[w,h],page:[pw,ph],toPage:[m.a,m.b,0,m.c,m.d,0,m.e,m.f,1],word:sheet,grain,box:[box.x,box.y,box.w,box.h],
      from,shine,bars:{floats:bars},marks:[...d[0],...d[1]],marks2:[...d[2],0,0],dotSize:dotSize(phone),lampOn:lamp(t),
      middle:[box.x+box.w*.47,box.y+box.h*.62,phone?.80:1,0]})
    glass.fill()
    c.save();c.globalCompositeOperation='multiply'
    c.drawImage(glass.canvas,0,0,W,H,0,0,w,h)
    c.restore()
  }
}
export {rand,sat}
