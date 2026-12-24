import * as T from 'three'
import list from '../../../art/ending/score/flakes.json' with {type:'json'}
import {tone} from '../world/glsl.ts'
import {base,f} from '../swirl/glsl.ts'
import {glowing} from '../swirl/lights.ts'
import {lasts} from '../timing.ts'
import {cues,staff} from './place.ts'

// It still snows in the hall, and the flakes come to rest on five long strings.
// Ten of them are large, one on every beat, and where they touch down they are
// notes. Lane `score` writes when each one lands, on the clock of `snow`, and how
// high it sounds.
const letters=[0,0,1,1,2,3,3,4,4,5,5,6]
// Lines and spaces above the lowest line of a treble staff, which is an E.
const place=(midi:number)=>Math.floor(midi/12)*7+letters[midi%12]-37
export const hits=(list as {t:number,midi:number}[]).map(({t,midi},i)=>({t:t-lasts.snow,u:i/(list.length-1)*2-1,place:place(midi),
  // The string it touches: its own line, or the one below its space
  string:Math.max(0,Math.min(4,Math.floor(place(midi)/2)))}))

// How far a string swings where it is touched, and how that runs out both ways.
// The small flakes that lie on it swing with it.
export const swing=`
uniform float spread;
const vec4 hits[${hits.length}]=vec4[${hits.length}](${hits.map(h=>`vec4(${f(h.t)},${f(h.u)},${f(h.string)},${f(h.place)})`).join()});
float swing(float x,float string){
  float y=0.;
  for(int i=0;i<${hits.length};i++){
    float s=time-hits[i].x;
    if(s<0.||s>2.6||abs(string-hits[i].z)>.5)continue;
    float dx=x-hits[i].y*spread,w=.8+6.*s;
    y-=.17*exp(-2.1*s)*sin(21.*s)*exp(-dx*dx/(2.*w*w));
  }
  return y;
}
// They are there as soon as he has made it snow, and make room for the game
// column by column.
float held(float x){return 1.-smoothstep(0.,.10,time-${f(cues.unfold)}-.40*clamp((x-${f(staff.left)})/${f(staff.right-staff.left)},0.,1.));}
`
const long=24
export function arriving(uniforms:Record<string,T.IUniform>){
  // The strings themselves
  const g=new T.InstancedBufferGeometry(),n=300,xy:number[]=[],index:number[]=[]
  for(let i=0;i<=n;i++){xy.push(i/n*2-1,-1,0,i/n*2-1,1,0);if(i<n)index.push(2*i,2*i+1,2*i+2,2*i+2,2*i+1,2*i+3)}
  g.setAttribute('position',new T.Float32BufferAttribute(xy,3));g.setIndex(index)
  g.setAttribute('number',new T.InstancedBufferAttribute(new Float32Array([0,1,2,3,4]),1));g.instanceCount=5
  const strings=glowing(g,base+`uniform float time;`+swing+`
attribute float number;
varying float across,glow,gold;
void main(){
  float x=position.x*${f(long)},y=swing(x,number);
  vec4 q=modelViewMatrix*vec4(x,${f(staff.low)}+${f(staff.gap)}*number+y,${f(staff.z)},1.);
  float d=max(.1,-q.z),wide=max(.009,d*.00080);
  q.y+=position.y*wide*2.5;gl_Position=projectionMatrix*q;
  across=position.y*2.5;
  // They come out of the dark from the middle, and shine where they are touched.
  glow=ease(-3.4,-2.,time-.035*abs(x))*held(x)*(1.-smoothstep(${f(long*.55)},${f(long)},abs(x)));
  gold=min(1.,abs(y)*9.);
}`,tone+`
varying float across,glow,gold;
void main(){gl_FragColor=vec4(light(mix(vec3(.50,.47,.44),vec3(1.,.86,.56),gold)*(.55+.45*gold))*exp(-across*across*1.6)*glow,1.);}`,uniforms,18)
  // The ten
  const q=new T.InstancedBufferGeometry()
  q.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));q.setIndex([0,1,2,2,1,3])
  q.setAttribute('hit',new T.InstancedBufferAttribute(new Float32Array(hits.flatMap(h=>[h.t,h.u,h.place,h.string])),4));q.instanceCount=hits.length
  const heads=glowing(q,base+`uniform float time;`+swing+`
attribute vec4 hit;
varying vec2 at;
varying vec4 how;
varying float side;
void main(){
  float s=time-hit.x,up=max(0.,-s),x=hit.y*spread;
  // It falls slowly, sways a little, and is on its place when it is on the beat.
  vec3 p=vec3(x+(.26*sin(up*1.5+hit.y*9.)-.26*sin(hit.y*9.))*(1.-exp(-up)),${f(staff.low)}+${f(staff.gap*.5)}*hit.z+up*1.15,${f(staff.z)}+.03+.35*(1.-exp(-up)));
  if(s>0.)p.y+=swing(x,hit.w);
  at=position.xy*vec2(.62,1.75);
  // Stem down above the middle line, as it is written
  side=hit.z>4.5?-1.:1.;at.y+=side*1.15;
  how=vec4(max(0.,s),ease(.0,.42,s),up,held(x)*(1.-ease(2.2,3.0,up)));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(at,0.),1.);
}`,base+tone+`
varying vec2 at;
varying vec4 how;
varying float side;
void main(){
  float s=how.x,m=how.y,aa=max(fwidth(at.x),.002);
  // A flake with six arms, turning slowly
  float r=length(at)/.25,a=atan(at.y,at.x)+how.z*.7,w=1.0471976,h=abs(mod(a+w*.5,w)-w*.5);
  vec2 o=r*vec2(cos(h),sin(h));float thin=.045,soft=aa/.25,star=0.;
  star=smoothstep(thin+soft,thin,o.y)*step(o.x,.97);
  for(int i=0;i<3;i++){float b=.34+.23*float(i),l=.30-.06*float(i);vec2 c=o-vec2(b,0.);float k=clamp(dot(c,vec2(.5,.866)),0.,l);star=max(star,smoothstep(thin*.8+soft,thin*.8,length(c-vec2(.5,.866)*k)));}
  star=max(star,smoothstep(.16+soft,.16,r));
  // The head of a note, and its stem
  vec2 v=vec2(at.x*.94+at.y*.342,-at.x*.342+at.y*.94)/vec2(.32,.215);
  float head=smoothstep(1.+aa/.215,1.-aa/.215,length(v)),grow=ease(.12,.55,s);
  float stem=smoothstep(.016+aa,.016,abs(at.x-side*.285))*step(0.,at.y*side)*smoothstep(1.62*grow+aa,1.62*grow,at.y*side)*step(.01,grow);
  float halo=exp(-dot(at,at)*9.)*(.16+.9*exp(-s*5.)*step(.0001,s));
  vec3 cold=vec3(.74,.86,1.05),gold=vec3(1.22,.90,.45);
  vec3 c=mix(cold,gold,m)*(max(star*(1.-m),max(head,stem)*m)+halo*mix(.8,1.,m));
  c*=1.+1.1*exp(-s*4.)*step(.0001,s);
  c*=how.w;
  gl_FragColor=vec4(light(min(c,1.))+max(c-1.,0.),1.);
}`,uniforms,21)
  strings.layers.set(0);heads.layers.set(0)
  return {strings,heads}
}
