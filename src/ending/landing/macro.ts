import {type C,ease,spot} from '../../overture/paint.ts'
import {landing as lasts} from '../timing.ts'
import type {Glass} from './glass.ts'
import {cues} from './times.ts'
import {crayon,dotSize,dots} from './page.ts'
import {now} from './slice.ts'

// So close to the third dot that paper has a landscape. The sheet underneath is
// still the page of the opening. Over it go the fibres that nobody saw before.
const paper=/* glsl */`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;
uniform vec2 frame;uniform mat3 toPage;uniform float amount,scale;
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
// Long thin threads that bend: the ridges of a stretched noise.
float threads(vec2 p,float a,float wide,float n){
  float s=sin(a),c=cos(a);p=vec2(c*p.x-s*p.y,s*p.x+c*p.y);
  p.y+=1.6*sin(p.x*.16+n)+.9*(noise(p*.23+n)-.5)*4.;
  float r=1.-abs(2.*noise(vec2(p.x*.085+n*3.1,p.y*wide+n))-1.);
  return pow(r,14.)*smoothstep(.35,.7,noise(p*vec2(.06,.33)+n*7.));
}
float height(vec2 p){
  float felt=noise(p*.55+3.)*.55+noise(p*1.35+9.)*.30+noise(p*3.1)*.16;
  float f=threads(p,.3,1.1,1.)+.9*threads(p,1.35,1.3,5.)+.8*threads(p,2.4,1.2,11.)+.6*threads(p,-.35,1.9,17.);
  return felt*.95+f*.40+.10*noise(p*8.5);
}
void main(){
  vec2 px=vec2(uv.x,1.-uv.y)*frame,p=(toPage*vec3(px,1.)).xy;
  float e=max(.10,1.1/scale),h=height(p),x=height(p+vec2(e,0.)),y=height(p+vec2(0.,e));
  vec2 g=vec2(x-h,y-h)/e;
  float lit=dot(g,normalize(vec2(-.62,-.78)));
  // Light from the lamp, upper left. White is the page as it is.
  float shade=clamp(.30-lit*.42+(.52-h)*.16,0.,1.);
  vec3 c=1.-shade*vec3(.23,.29,.40);
  // A few darker fibres that went into the pulp.
  float dark=threads(p+31.,.9,2.3,23.)*step(.62,noise(p*.045+3.));
  c*=1.-dark*vec3(.10,.17,.24);
  color=vec4(mix(vec3(1.),c,amount),1.);
}`

// The last frame, for whoever takes over: dot, line and scale of the page.
export function last(w:number,h:number){
  const phone=w/h<1.01,m=Math.min(w,h),r=m*(phone?.17:.135)
  return {x:w*(phone?.40:.44),y:h*(phone?.50:.53),r,to:w*(phone?.40:.44)+2.3*r,thick:.16*r,roll:0,scale:r/dotSize(phone)}
}
// How far the line has come, in radii of the dot, counted from its middle.
export const reach=(t:number)=>t<=cues.line?0:2.3*((t-cues.line)/(lasts-cues.line))**1.15

// The fibres are drawn no finer than this many pixels along the long side. The
// credits take over with the same number.
export const finest=1920
export class Macro{
  constructor(private glass:Glass){}
  compile(){this.glass.compile('paper',paper)}
  // Fibres over the page, as soon as one could see them.
  draw(c:C,w:number,h:number,toPage:DOMMatrix,scale:number){
    const amount=ease(2.6,7.5,scale*1080/Math.min(w,h)*(w<h?1.35:1))
    if(amount<=0)return
    const k=Math.min(1,finest/Math.max(w,h)),W=Math.round(w*k),H=Math.round(h*k),m=toPage
    this.glass.size(W,H)
    this.glass.use('paper',{frame:[w,h],toPage:[m.a,m.b,0,m.c,m.d,0,m.e,m.f,1],amount,scale:scale*k})
    this.glass.fill()
    c.save();c.globalCompositeOperation='multiply';c.drawImage(this.glass.canvas,0,0,W,H,0,0,w,h);c.restore()
  }
}
const close=new Map<string,ReturnType<typeof crayon>>()
export const forgetWax=()=>close.clear()
export function *prepareWax(phone:boolean){
  const r=dotSize(phone)
  for(const i of [0,1,2])if(!close.has(i+':'+r)){close.set(i+':'+r,crayon(r,i*2.7+1.3,20));yield 'work' as const}
}
// The dots again, with everything one sees from here. In the page's own units.
export function wax(c:C,phone:boolean,level:number,only=false){
  if(level<=0)return
  now(prepareWax(phone))
  const r=dotSize(phone)
  for(const i of only?[2]:[0,1,2]){
    const [x,y]=dots(phone)[i],w=close.get(i+':'+r)!
    c.save();c.globalAlpha*=level
    // Wax has a thickness.
    if(!only){c.save();c.globalCompositeOperation='multiply';spot(c,x+r*.10,y+r*.13,r*1.22,r*1.18,'#7a3a2a00','#7a3a2a00','#7a3a2a70','#7a3a2a00');c.restore()}
    c.drawImage(w.canvas,x-w.n,y-w.n,2*w.n,2*w.n)
    c.restore()
  }
}
// It starts to glow, and the first bit of the line leaves.
// `alone`: only the glow, and nothing follows it.
export function ember(c:C,phone:boolean,t:number,alone?:number){
  const g=alone??ease(cues.glow,lasts-.15,t)
  if(g<=0)return
  const r=dotSize(phone),[x,y]=dots(phone)[2],d=alone===undefined?reach(t)*r:0
  c.save()
  c.globalAlpha=g
  spot(c,x,y,r*2.2,r*2.2,'#ff5a3c8c','#ff5a3c66','#ff5a3c30','#ff5a3c0e','#ff5a3c00')
  spot(c,x,y,r*1.0,r*.96,'#ff8a62f2','#ff6a48e6','#ff5a3cc4','#ff5a3c66','#ff5a3c00')
  if(d>r*.2){
    c.globalAlpha=1;c.lineCap='round'
    const go=(width:number,color:string)=>{c.strokeStyle=color;c.lineWidth=width*r;c.beginPath();c.moveTo(x,y);c.lineTo(x+d,y);c.stroke()}
    go(.62,'#ff5a3c12');go(.44,'#ff5a3c1e');go(.29,'#ff5a3c3c');go(.16,'#ff6a48')
    spot(c,x+d,y,r*.42,r*.42,'#ffb89ad0','#ff7a5458','#ff5a3c00')
    spot(c,x+d,y,r*.10,r*.10,'#fff1e6','#fff1e6e0','#ffd2bc00')
  }
  c.restore()
}
