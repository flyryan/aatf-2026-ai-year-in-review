import {DataTexture,RGBAFormat,FloatType,Vector3} from 'three'
import {segments} from '../../september/flow-map.ts'
import {trace,scale} from '../../september/streamlines.ts'
import {mix,rand} from '../../stage/math.ts'
import type {Step} from '../station.ts'
import {centre} from './city.ts'
import {cue} from './time.ts'

// The swirl of the opening, once more: the same table of paths, the same turn.
// Its upper half stands on the black floor, and the floor shows the other half.
const rows=117,size=4.5,low=.35,eye=.2
const f=(x:number)=>Number.isInteger(x)?x+'.':String(x)
export const turnAt=(t:number)=>{const d=t-cue.full;return .62*d+.014*d*d}
export const whirl=/* glsl */`
uniform highp sampler2D flow;
// At first it is a wide wheel with an empty eye. Then it draws itself up.
float rise(float t){return .08+.92*smoothstep(${f(cue.full+1)},${f(cue.full+3)},t);}
float eyeOf(float t){return mix(.85,.2,smoothstep(${f(cue.full+1)},${f(cue.full+3)},t));}
float turnAt(float t){float d=t-${f(cue.full)};return .62*d+.014*d*d;}
// How far out, the angle, how high. u runs along the path from the rim inwards
// and up. The outer families take their time at the rim, as they do there.
vec3 whirl(float row,float u,float own,float drift,float t){
  float power=mix(.63+.32*own,1.07+1.2*own,step(row,52.5));
  float s=pow(clamp(u*.955,0.,1.),power)*${segments-.01};int i=int(s),j=int(row);
  vec4 p=mix(texelFetch(flow,ivec2(i,j),0),texelFetch(flow,ivec2(i+1,j),0),fract(s));
  vec3 w=vec3(sqrt(p.x*p.x+eyeOf(t))*${f(size)},p.w+p.y+turnAt(t)+drift,abs(p.z)*${f(size)}*rise(t));
  // Above the rim it tapers steadily from a broad foot, each path to its own
  // height, and at the very top single lights fly off.
  float id=fract(own*13.7+row*.618),high=smoothstep(3.,17.,w.z);
  w.z*=mix(1.,.46+.74*id*id,high);
  w.x*=mix(1.,.34+.34*fract(id*7.3),smoothstep(1.5,15.,w.z));
  w.x+=smoothstep(.80,1.,id)*high*high*(1.5+7.*fract(id*31.));
  w.z+=${low};
  return w;
}
// Three arms that one can follow. They turn with everything else, and wind the
// way the paths do. The column in the middle has none.
float armAt(vec3 w,float t){
  float r=w.x*${f(+(1/4.5).toFixed(4))},k=.5+.5*cos(3.*(w.y-turnAt(t)+4.3*log(max(r,.3))));
  return mix(.70,.05+1.35*k*k,smoothstep(1.05,1.7,r));
}
// The light of the opening: a white gold core, gold, and a hot copper rim.
vec3 goldAt(float r){
  float j=(r-${f(1.2)})*${f(+(.098/size).toFixed(5))};
  return mix(mix(vec3(1.,.72,.34),vec3(1.,.47,.105),smoothstep(.05,.17,j)),vec3(1.,.185,.022),smoothstep(.19,.41,j));
}
vec3 whirlAt(vec3 w){return vec3(cos(w.y)*w.x,w.z,${f(centre)}-sin(w.y)*w.x);}`
// The very table of the opening (openingFlow), row by row, so that no single
// step holds up the film that is still playing.
export function* flowTable():Generator<Step,DataTexture>{
  const data=new Float32Array(rows*(segments+1)*4)
  for(let row=0;row<rows;row++){
    const family=row<53?0:row<89?1:2,id=row-[0,53,89][family],n=[182,176,172][family],u=(j:number)=>rand(1011*family+id*17+5+j)
    const side=id%4<2?0:Math.PI,to=id%2===0?1:-1
    const r0=[1.61+.65*u(2),1.08+.66*u(2),.33+.47*u(2)][family],z0=[.0085+.124*u(4),.037+.105*u(4),.040+.206*u(4)][family]
    const high=[.43+1.41*u(3),1.39+.96*u(3),1.76+.59*u(3)][family],start=family===0?side-.32+(u(1)-.5)*1.54:side-.27+(u(1)-.5)*3.62
    const line=trace(r0,z0*to,high*to,start,n)
    for(let j=0;j<=segments;j++){
      const p=j/segments*n,k=Math.min(n-1,Math.floor(p)),q=p-k,a=line[k],b=line[k+1]
      data.set([scale*mix(a.r,b.r,q),mix(a.theta,b.theta,q)-start,scale*mix(a.z,b.z,q),start],4*(row*(segments+1)+j))
    }
    if(row%12===11)yield 'work'
  }
  const t=new DataTexture(data,segments+1,rows,RGBAFormat,FloatType)
  t.needsUpdate=true
  return t
}
// The red line's own way through the swirl: in from December's street, round
// the eye and up. It stands still, and the line runs along it.
export function thread(from:Vector3,data:Float32Array){
  const row=60,at=(j:number)=>[0,1,2].map(k=>data[4*(row*(segments+1)+j)+k])
  const points:Vector3[]=[],start=Math.atan2(centre-from.z,from.x)
  for(let j=0;j<=segments;j+=4){
    const [r,a,z]=at(j),k=j/segments,wide=Math.sqrt(r*r+eye)*size
    // It starts where the street meets the water and falls into the current.
    const reach=wide+(Math.hypot(from.x,from.z-centre)-wide)*(1-Math.min(1,k*5))**2,q=start+a*.92+k*.5
    points.push(new Vector3(Math.cos(q)*reach,.05+(Math.abs(z)*size+low)*Math.min(1,k*6)**2,centre-Math.sin(q)*reach))
  }
  // It comes straight up the street and bends into the current without a corner.
  const into=points[6],next=points[7].clone().sub(into).normalize(),long=from.distanceTo(into)
  const a=new Vector3(from.x,.05,from.z+4),b=a.clone().add(new Vector3(0,0,-long*.45)),c=into.clone().addScaledVector(next,-long*.45)
  const curve=Array.from({length:9},(_,i)=>{const t=i/9,u=1-t;return new Vector3().addScaledVector(a,u*u*u).addScaledVector(b,3*u*u*t).addScaledVector(c,3*u*t*t).addScaledVector(into,t*t*t)})
  return [...curve,...points.slice(6)]
}
