import * as T from 'three'
import {tone} from '../world/glsl.ts'
import {base,f} from '../swirl/glsl.ts'
import {glowing} from '../swirl/lights.ts'
import {bar,cues,speed,S,staff} from './place.ts'
import {type Note,isDrum,notes,stringOf} from './notes.ts'

// The staff's five lines are strings. A note that is played makes its string
// swing: a standing wave with as many bellies as the note is high.
const voices=4
const vertex=base+`
uniform float time,nose;
uniform vec4 played[${5*voices}];
attribute float number;
varying float across,glow,far_;
void main(){
  float x=mix(-46.,46.,position.x);
  vec3 p=vec3(x,${f(staff.low)}+${f(staff.gap)}*(4.-number),${f(staff.z)});
  float y=0.,lift=0.;
  int n=int(number)*${voices};
  for(int i=0;i<${voices};i++){
    vec4 v=played[n+i];
    if(v.x<0.)continue;
    // It starts where the engine plucks it and runs out both ways.
    float reach=smoothstep(0.,2.5,v.x*46.-abs(x-nose+1.9)+2.5);
    float ring=exp(-v.x*2.3)*v.y*reach;
    y+=ring*.20*sin(v.z*x+v.w)*cos(v.x*(34.+v.z*9.));
    lift+=ring;
  }
  // Wires sag a little from pole to pole.
  p.y+=y;
  vec4 q=modelViewMatrix*vec4(p,1.);
  float d=max(.1,-q.z),wide=max(.012+.010*min(1.,lift),d*.00075);
  q.y+=position.y*wide*3.;
  gl_Position=projectionMatrix*q;
  across=position.y*3.;glow=lift;far_=x;
}`
const fragment=tone+`
uniform float time,show,final,dusk;
varying float across,glow,far_;
void main(){
  float core=exp(-across*across*2.2);
  float halo=exp(-across*across*.35)*.30*min(1.5,glow);
  vec3 c=mix(vec3(1.,.78,.42),vec3(1.,.93,.74),min(1.,glow))*(core*(.62+1.3*glow)+halo);
  c*=mix(1.,.85,final)*dusk;
  gl_FragColor=vec4(light(min(c,1.))*show+max(c-1.,0.)*show,1.);
}`
export function strings(uniforms:Record<string,T.IUniform>){
  const g=new T.InstancedBufferGeometry(),n=420,xy:number[]=[],index:number[]=[]
  for(let i=0;i<=n;i++){xy.push(i/n,-1,0,i/n,1,0);if(i<n)index.push(2*i,2*i+1,2*i+2,2*i+2,2*i+1,2*i+3)}
  g.setAttribute('position',new T.Float32BufferAttribute(xy,3));g.setIndex(index)
  g.setAttribute('number',new T.InstancedBufferAttribute(new Float32Array([0,1,2,3,4]),1));g.instanceCount=5
  const played=Array.from({length:5*voices},()=>new T.Vector4(-1,0,0,0))
  const mesh=glowing(g,vertex,fragment,Object.assign(uniforms,{played:{value:played}}),19)
  const lists:Note[][]=[[],[],[],[],[]]
  for(const o of notes)if(o.version>1&&!isDrum(o))lists[stringOf(o)].push(o)
  return {mesh,update(t:number){
    lists.forEach((list,s)=>{
      const now=list.filter(o=>o.t<=t+1e-4&&t-o.t<1.8).slice(-voices)
      for(let i=0;i<voices;i++){
        const v=played[s*voices+i],o=now[i]
        if(o)v.set(t-o.t,.35+.75*o.level*Math.min(1,.4+o.hold),.28+(o.midi-30)*.021,o.midi*1.7);else v.set(-1,0,0,0)
      }
    })
  }}
}
// Poles carry the wires. One goes by with every bar: they are the bar lines.
export const poleGap=speed*S*bar
export const poleAt=(k:number,t:number,nose:number)=>nose-1.9+(cues.first+bar*k-t)*speed*S
