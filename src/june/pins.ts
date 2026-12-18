import {ease,pulse,windowed} from '../overture/paint.ts'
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
export function rigAt(t:number,station:Station){
  const {seat,side,foot,shoulder,hole,i}=station
  const primary=i===7
  const attempt=primary?windowed(t,69.56,events.miss,events.miss+.126,72.23):0
  const recoil=primary?2.2*ease(events.miss,events.miss+.021,t)*pulse(t,events.miss+.057,.021):0
  const lost=1-ease(primary?71.69:seat-1.32,primary?73.86:seat-.76,t)
  const offset=side*(primary?28:13+i)*lost
  const align=ease(seat-.91,seat-.355,t)
  const sink=ease(seat-.355,seat,t)
  const gap=primary?48:43+11*Math.cos(3.04*t+i*3.16)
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
    ready:ease(seat,seat+.146,t),light:pulse(t,seat+.126,.155),miss:primary?pulse(t,events.miss,.165):0}
}
export type InsertArm=ReturnType<typeof rigAt>
