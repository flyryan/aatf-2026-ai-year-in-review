import {ease,mix,pulse,windowed} from '../overture/paint.ts'
import type {Side,Vec} from '../may/folding.ts'
import {events} from './timing.ts'

// Fit the four corners of the workbench at a 1000 unit reference width.
// Across the surface, all drawing and motion share this homography. The
// projected vertical shafts get smaller towards the back of the room.
const u=-.2178451929511488,v=1.5893821101940664
export const width=1020,depth=1550
export function bench([x,y,z]:Vec){
  const s=.5+x/width,t=y/depth
  const k=1/(1+u*s+v*t)
  return {x:(264+(921*(1+u)-264)*s+(692*(1+v)-264)*t)*k,
    y:(458+(597*(1+u)-458)*s+(144*(1+v)-458)*t-z*.546)*k,k:k*.546}
}
export const joint=[155,140] as const
// How far beside the hole the first robot's two failed tries come down.
export const tries=[28,12.5] as const
export const dieHeight=42,pinLength=64,insert=30
export const stations=Array.from({length:8},(_,i)=>{
  const side:Side=i%2===0?-1:1,number=3-Math.floor(i/2)
  const center=(i%2===0?-1:1)*242,at=175+number*378
  const foot:Vec=[center+side*115,at,8]
  const shoulder:Vec=[foot[0],at,62]
  const hole:Vec=[center-side*94,at,dieHeight]
  const seat=events.seat(i)
  return {side,center,at,foot,shoulder,hole,seat,i}
})
export type Station=typeof stations[number]

// A working change passes down the centre rail to the next station.
// Both ends meet the inner edge of a baseplate in the bench's own plane.
export const socket=53
export function sharedCode(t:number,s:Station):Vec|undefined{
  const next=stations[s.i+2]
  if(!next||t<s.seat||t>next.seat)return
  const u=(t-s.seat)/(next.seat-s.seat)
  if(u<.18)return [s.side*socket*(1-u/.18),s.at,2]
  if(u>.82)return [next.side*socket*(u-.82)/.18,next.at,2]
  return [0,mix(s.at,next.at,(u-.18)/.64),2]
}

export function rigAt(t:number,station:Station){
  const {seat,side,foot,shoulder,hole,i}=station
  const primary=i===7
  // The first robot misses, corrects itself and misses by less. The third
  // time it has the code of the others.
  const touch=[events.miss,events.again]
  const attempt=primary?windowed(t,69.56,touch[0],touch[0]+.126,71.72)+windowed(t,71.78,touch[1],touch[1]+.1,72.86):0
  const recoil=primary?touch.reduce((sum,at,k)=>sum+(2.2-k)*ease(at,at+.021,t)*pulse(t,at+.057,.021),0):0
  const lost=1-ease(primary?72.6:seat-1.32,primary?74.3:seat-.76,t)
  const offset=side*(primary?mix(tries[0],tries[1],ease(71.36,71.92,t)):13+i)*lost
  const align=ease(seat-.91,seat-.355,t)
  const sink=ease(seat-.355,seat,t)
  // The other stations are already testing independently when the
  // view widens. Each gripper lifts clear before its final alignment.
  const probe=windowed(t,72.16,72.84,seat-1.38,seat-.96)
  const gap=primary?48:46-probe*(18+17*Math.sin((t-72)*(4.3+.22*i)+2.3*i))
  const clearance=(1-align)*(gap*(1-attempt)+recoil)
  const height=hole[2]+clearance-insert*sink
  const jaw=ease(seat+.049,seat+.235,t)
  const lift=ease(seat+.24,seat+.846,t)
  const axis=hole[0]+offset
  const tip:Vec=[axis,hole[1],height]
  const contact:Vec=[axis,hole[1],height+pinLength-12+lift*52]
  const wrist:Vec=[axis,hole[1],contact[2]+60]
  // Solve the two-link reach on its upper branch. The tool stays
  // vertical from the failed attempt through contact and release.
  const dx=wrist[0]-shoulder[0],dz=wrist[2]-shoulder[2]
  const d=Math.hypot(dx,dz)
  const along=(joint[0]**2-joint[1]**2+d*d)/(2*d)
  const rise=Math.sqrt(joint[0]**2-along**2)
  const elbow:Vec=[shoulder[0]+(along*dx+side*rise*dz)/d,hole[1],shoulder[2]+(along*dz-side*rise*dx)/d]
  return {side,shoulder,foot,elbow,wrist,contact,jaw,tip,inserted:insert*sink,
    ready:ease(seat,seat+.146,t),light:pulse(t,seat+.126,.155),miss:primary?pulse(t,touch[0],.165)+.62*pulse(t,touch[1],.15):0}
}
export type InsertArm=ReturnType<typeof rigAt>
