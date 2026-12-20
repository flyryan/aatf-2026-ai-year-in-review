import {TAU,ease,windowed,type Point} from '../overture/paint.ts'
import {travel,type Vec} from './camera.ts'
import {strike,contact} from './cage.ts'

// The cage front is Z=0. Positive Z points out of the cage, toward the
// viewer. The insect follows a single volume from behind the rails past
// the lens and back down the length of the carriage.
export function flight(t:number){
  // Carry the nose into the left rod at speed. It rebounds briefly
  // while the torn rods clear a path for the wings.
  const dt=t-strike
  const approach=dt<0?dt*Math.exp(dt*8):0
  const X=41*approach+travel(t,[[115,344],[116.86,335],[117.36,316],[117.89,302],[118.64,331],[119.38,352],[strike,contact[0]-18.98],[119.92,377.1],[120.23,397],[120.59,413],[121.02,430],[121.19,445],[121.52,474],[122.15,502],[122.87,570],[124.65,890]])
  const Y=travel(t,[[115,228],[116.92,209],[117.6,174],[118.08,152],[118.82,171],[119.45,192],[strike,contact[1]+.9],[119.92,190],[120.25,194],[120.61,178],[120.98,162],[121.24,161],[121.85,150],[122.47,143],[123.55,68],[124.54,-41]])
  const Z=67*approach+travel(t,[[115,-34],[117.47,-52],[118.69,-34],[119.51,-36],[strike,-12.67],[119.93,-15.8],[120.31,27],[120.6,99],[121.02,211],[121.15,222],[121.37,202],[121.91,16],[122.47,-246],[123.12,-1307],[124.55,-4187]])
  const yaw=travel(t,[[115,3.22],[117.39,3.38],[117.94,1.66],[118.43,.354],[119.11,-.16],[strike,.915],[120.41,1.401],[120.76,1.36],[121.09,.21],[121.31,-.22],[121.67,-1.32],[122.31,-1.41],[124.26,-1.6]])
  const pitch=travel(t,[[115,.15],[117.56,.79],[118.05,.09],[118.68,-.53],[119.37,.09],[strike,.056],[119.94,.18],[120.26,-.087],[120.76,.29],[121.17,.14],[121.83,.062],[122.53,.38],[123.62,.33]])
  const bank=travel(t,[[115,.11],[117.18,-.17],[117.9,-.49],[118.59,.22],[119.09,.12],[strike,-.05],[120.44,.31],[120.89,.14],[121.15,-.48],[121.7,.22],[122.34,-.22],[123.8,.12]])
  const tuck=windowed(t,119.57,119.86,120.17,120.38)
  const phase=(t-116)*TAU*4.24+.64*Math.sin(6.1*t)
  return pose([X,Y,Z],[yaw,pitch,bank],tuck,phase)
}

// The carriage and the sealed reading room use the same hinged insect.
// Only the path, lens, wing phase and roll about the spine change.
export function pose([X,Y,Z]:Vec,[yaw,pitch,bank]:Vec,tuck:number,phase:number,
  [cx,cy,focal]:Vec=[437,172,336]){
  const s=Math.sin(yaw),h=Math.cos(yaw),p=Math.sin(pitch),q=Math.cos(pitch),b=Math.sin(bank),a=Math.cos(bank)
  const forward:Vec=[q*h,-p,q*s]
  const down:Vec=[p*h*a-s*b,q*a,p*s*a+h*b]
  const across:Vec=[-s*a-p*h*b,-q*b,h*a-p*s*b]
  const world=([i,j,k]:Vec):Vec=>[
    X+i*forward[0]+j*down[0]+k*across[0],
    Y+i*forward[1]+j*down[1]+k*across[1],
    Z+i*forward[2]+j*down[2]+k*across[2]
  ]
  const map=(v:Vec):Point=>{
    const [x,y,z]=world(v),k=focal/(focal-z)
    return [cx+(x-cx)*k,cy+(y-cy)*k]
  }
  // Camera vector in the insect's local frame for self-occlusion,
  // highlights, and deciding which leg or wing passes behind the shell.
  const range=Math.hypot(cx-X,cy-Y,focal-Z)
  const dot=([x,y,z]:Vec)=>(x*(cx-X)+y*(cy-Y)+z*(focal-Z))/range
  const eye:Vec=[dot(forward),dot(down),dot(across)]
  const [x,y]=map([0,0,0])
  // Each wing flaps about its own longitudinal hinge, pitches into
  // the upstroke, then flexes slightly behind the leading edge.
  const wing=(side:number,u:number,v:number):Vec=>{
    const beat=phase-.28*u-.11*v+.035*side
    const lift=(.59+.702*Math.sin(beat))*(1-.91*tuck)+.82*tuck
    const reach=(21-9*tuck)*u
    const arc=reach*Math.sin(lift),span=reach*Math.cos(lift)
    return [5.7-(5+14*tuck+2.12*Math.cos(beat))*u-5.7*v,
      -2.23-arc+.91*v+1.92*Math.cos(beat)*v,side*(3.52+span-.26*v)]
  }
  return {x,y,Z,map,world,eye,range,wing,tuck,phase,scale:focal/(focal-Z)}
}
export type Flight=ReturnType<typeof flight>
