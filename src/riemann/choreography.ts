import {type Point,mix,ease,TAU} from '../overture/paint.ts'
import {type Vec,type Pose,type Paper,unit,delta,cross,dot,mul,plus,project} from './origami.ts'
import {type View} from './light.ts'
import {dialCamera} from './ephemeris.ts'

// Each key describes a screen position at a distance of four, then
// depth and the animator's trim on the bank.
type Cue=[time:number,x:number,y:number,z:number,bank:number]
const parts:[Cue[],Cue[]]=[[
  [50.55,0,.4,5.5,-.7],[51.2,-.29,.137,4.65,-.6],
  [52.12,-.834,-.422,3.87,.48],[52.71,-.617,-.665,4.01,.91],
  [53.56,.286,-.157,4.76,-.34],[54.28,.853,.28,4.31,-1.04],
  [54.96,.618,.662,3.5,-.87],[55.86,-.403,.091,3.41,.46],
  [56.49,-.775,-.314,4.41,.98],[57.16,-.42,-.693,5.47,.63],
  [58.2,.612,-.304,5.25,-.275],[59.07,.881,.22,4.22,-.81],
  [60.12,.017,.56,3.16,-.32],[61.03,-.786,.10,4.07,.413],
  [61.54,-.48,-.437,5.39,.46],[62.47,.92,-1.12,4.66,-.57],
  [63.8,3.62,-2.2,5,-.11],[66,6,-5,6,.02]
],[
  [50.55,0,.4,5.5,.44],[51.25,.379,.24,4.4,.69],
  [52.16,.824,-.278,4.26,.14],[52.94,.574,-.524,3.08,-.77],
  [53.67,-.125,.273,2.84,.14],[54.66,-.752,.683,4.15,.77],
  [55.28,-.854,.202,4.83,.25],[56.07,.114,-.363,4.32,-.44],
  [56.93,.834,-.628,3.23,-.78],[57.69,.712,-.021,2.73,-.29],
  [58.52,-.192,.415,2.64,.638],[59.53,-.827,-.172,4.01,1.03],
  [60.3,.127,-.637,3.83,-.16],[60.78,.592,-.389,2.35,-.5],
  [61.39,-.639,.418,2.74,-1.14],[61.89,-.99,.147,3.48,-.658],
  [62.48,-.809,-.146,4.16,-.76],[63.11,-.628,.067,4.13,-.4],
  [63.68,-.898,.468,3.048,.35],[64.43,-1.74,.445,.82,.56],
  [65.5,-9,.19,.58,1.26],[67.2,-12,-1,.52,.57]
]]
const paths=parts.map(list=>list.map(([time,x,y,z,bank])=>({time,bank,pos:[x*z/4,y*z/4,z] as Vec})))
function vertex(id:Paper,t:number){
  const cues=paths[id]
  const k=Math.max(0,Math.min(cues.length-2,cues.findLastIndex(({time})=>time<=t)))
  const a=cues[k],b=cues[k+1],prior=cues[k-1]??a,after=cues[k+2]??b
  const duration=b.time-a.time
  const u=Math.max(0,Math.min(1,(t-a.time)/duration)),v=1-u
  const p=a.pos.map((x,j)=>{
    const first=(b.pos[j]-prior.pos[j])/(b.time-prior.time)
    const last=(after.pos[j]-a.pos[j])/(after.time-a.time)
    return mix(x,b.pos[j],u*u*(1+2*v))+duration*u*v*(v*first-u*last)
  }) as Vec
  return {p,bank:mix(a.bank,b.bank,u*u*(1+2*v))}
}
export const position=(id:Paper,t:number)=>vertex(id,t).p
export const wingCycle=(id:Paper,t:number)=>TAU*((t-50.55)*(id===1?1.69:1.487)+.083*Math.sin((t-50.55)*2.4)+id*.18)
// Use the same horizon as the closing flight. Near a vertical climb
// there is almost no horizontal velocity, so the bearing can race by
// half a turn while the nose barely moves. Let the wings follow that
// turn over a quarter of a second on either side of the summit.
function level(heading:Vec){return unit(cross([0,-1,0],heading))}
function horizon(id:Paper,t:number,heading:Vec){
  const side=level(heading)
  let turn=0
  for(let i=-8;i<=8;i++){
    if(i===0)continue
    const dt=i/30
    const axis=level(delta(position(id,t+dt+.04),position(id,t+dt-.04)))
    turn+=Math.atan2(cross(side,axis)[1],dot(side,axis))
  }
  const angle=heading[1]*turn/17
  return plus(mul(side,Math.cos(angle)),mul(cross(heading,side),Math.sin(angle)))
}
export function gesture(id:Paper,t:number):Pose{
  const {p,bank}=vertex(id,t)
  const tangent=unit(delta(position(id,t+.04),position(id,t-.04)))
  const side=horizon(id,t,tangent)
  const approach=unit(delta(p,position(id,t-.36)))
  const departure=unit(delta(position(id,t+.46),p))
  const turn=-Math.atan(.82*dot(delta(departure,approach),side))+.16*bank
  const roll=turn*(1-tangent[1]**2)
  const size=(id===0?.399:.451)*ease(50.5,51.48,t)
  return {at:p,heading:tangent,roll,size,side}
}

// On tall phones and nearly-square tablets the snout occupies more
// of the frame. Move the camera and the flight's centre by equal and
// opposite allowances before the encounter.
export const clearance=({w,h,portrait:p}:View)=>p?ease(1.73,2.28,h/w):1-ease(1.15,1.63,w/h)
export function stage(v:View,t:number){
  const {w,h,portrait:p}=v
  const s=Math.min(p?w*.415:w*.249,p?h*.235:h*.368)
  const a=dialCamera(v,50.55)
  const leave=ease(50.55,52.015,t)
  const close=ease(59.9,62,t)
  const x=mix(a.x,w*(p?.5:.697-.005*close),leave)-w*(p?.035:.063)*clearance(v)*close
  const y=mix(a.y+143*a.k-.4*s,h*(p?.643:.525),leave)
  return {x,y,s}
}

export function landing(v:View,t:number):Point{
  const a=stage(v,t)
  const [x,y]=project(position(1,t))
  return [a.x+x*a.s,a.y+y*a.s]
}
