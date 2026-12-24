import * as T from 'three'
import {tone} from '../world/glsl.ts'
import {base,f} from '../swirl/glsl.ts'
import {glowing} from '../swirl/lights.ts'
import {S,bell,speed,staff,water} from './place.ts'
import {type Note,isDrum,isLead,notes} from './notes.ts'

// Every note is a light, at its pitch and at its time. It is lit where the
// engine passes and stays behind over the track, as long as it is held.
const vertex=base+`
uniform float time,nose,flip,final,dusk;
attribute vec4 note;
attribute vec2 more;
varying vec2 box;
varying vec3 ink;
varying float stretch,wet,far_;
void main(){
  far_=final;
  float age=time-note.x;
  float mine=step(more.y-.5,2.+final)*step(2.+final,more.y+.5);
  if(mine<.5||age<-.02||age>9.){gl_Position=vec4(0.,0.,-3.,1.);return;}
  float v=${f(speed*S)};
  float held=min(max(age,0.),note.y),x0=nose+${f(bell)}-age*v,x1=x0+held*v;
  float y=${f(staff.low)}+(note.z-60.)*.1;
  float lead=smoothstep(.55,.8,note.w);
  float r=mix(.030,.062,lead)*(1.+.9*exp(-age*7.))*(1.+final*(.25+.45*lead));
  // The wind of the train lets old lights rise and scatter.
  float loose=max(0.,age-1.2);
  y+=final*loose*(.10+.35*hash(more.x))+.05*sin(age*3.+more.x)*min(1.,loose);
  vec3 p=vec3(mix(x0,x1,.5),y,${f(staff.z+.04)}+final*(hash(more.x*3.)-.5)*min(1.5,loose));
  // A little nearer than a true mirror would show them, to have them in the picture.
  if(flip>.5)p.y=${f(water)}-(p.y-${f(water)})*.72;
  vec4 q=modelViewMatrix*vec4(p,1.);
  float d=max(.1,-q.z);r=max(r,d*mix(.0011,.0021,final*lead));
  float half_=held*v*.5+r;
  float e=mix(3.6,7.,final);
  q.xy+=vec2(position.x*(half_+r*(e-1.)),position.y*r*e*(1.+flip*3.));
  gl_Position=projectionMatrix*q;
  box=vec2(position.x*(half_/r+e-1.),position.y*e);stretch=half_/r;
  float playing=step(age,note.y),gone=1.-smoothstep(2.+3.*lead,4.5+4.*lead,age);
  vec3 c=mix(vec3(1.,.60,.20),mix(vec3(1.,.90,.66),vec3(1.,.80,.40),final),lead);
  ink=c*mix(.55,1.35,lead)*(.55+.45*playing+1.8*exp(-age*8.))*gone*mix(1.,.22,flip)*(1.+final*1.6)*dusk;
  wet=flip;
}`
const fragment=tone+`
uniform float time;
varying vec2 box;varying vec3 ink;varying float stretch,wet,far_;
void main(){
  vec2 q=vec2(max(0.,abs(box.x)-stretch+1.),box.y);
  float d=length(q);
  float tail=mix(1.,.35+.65*smoothstep(-stretch,stretch,box.x),step(1.5,stretch));
  float s=(1.-smoothstep(.55,1.05,d))+.34*exp(-d*1.35)*(1.-smoothstep(2.4,3.5,d))+far_*.085*exp(-d*.42)*(1.-smoothstep(4.,6.9,d));
  // In the river it is long and calm, and lies in strokes.
  if(wet>.5)s=exp(-q.y*q.y*.55)*exp(-max(0.,abs(box.x)-stretch)*1.2)*(.45+.55*sin(box.y*5.+1.3*sin(box.x*.22+time*.9)+time*2.2));
  vec3 c=ink*max(0.,s)*tail;
  // Over the bright sky a light needs something darker round it.
  float hold=clamp((.26*exp(-d*1.1)*(1.-smoothstep(2.2,3.5,d))+s)*max(ink.r,.0),0.,.9)*(1.-wet);
  gl_FragColor=vec4(light(min(c,1.))+max(c-1.,0.)*1.5,hold);
}`
export function beads(uniforms:Record<string,T.IUniform>,flip:boolean){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,2,1,3])
  // Two players on one note are one light.
  const seen=new Map<string,Note>()
  for(const o of notes){
    if(o.version<2||isDrum(o)||o.midi<56||/soft/.test(o.part))continue
    const key=o.version+':'+o.midi+':'+Math.round(o.t*8),was=seen.get(key),level=isLead(o)?.95:Math.min(.6,o.level)
    if(!was||was.level<level)seen.set(key,{...o,level})
  }
  const list=[...seen.values()]
  g.setAttribute('note',new T.InstancedBufferAttribute(new Float32Array(list.flatMap(o=>[o.t,o.hold,o.midi,o.level])),4))
  g.setAttribute('more',new T.InstancedBufferAttribute(new Float32Array(list.flatMap((o,i)=>[i,o.version])),2))
  g.instanceCount=list.length
  const mesh=glowing(g,vertex,fragment,{...uniforms,flip:{value:flip?1:0}},flip?9:22),m=mesh.material as T.ShaderMaterial
  m.blending=T.CustomBlending;m.blendSrc=T.OneFactor;m.blendDst=T.OneMinusSrcAlphaFactor
  return mesh
}
