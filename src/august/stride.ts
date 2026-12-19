import {type Point,mix,ease} from '../overture/paint.ts'
import {mod} from '../stage/math.ts'
import {feet} from './timing.ts'

// Units are shared with the track. At race pace a 1.75 m tall runner
// travels about 2.3 m between foot strikes.
export const stepLength=398
export const stance=.402
export const lengths=[88,86] as const
const toe=83,ankle=27,sole=14
const phaseAt=(steps:number,side:number)=>mod(steps+side,2)
function onTrack(u:number):Point{
  const a=pitch(u)
  return [toe-u*stepLength-ankle*Math.cos(a)+sole*Math.sin(a),-ankle*Math.sin(a)-sole*Math.cos(a)]
}
function pitch(u:number){
  if(u<=stance)return .816*ease(.142,.454,u)
  if(u<.85)return mix(.816*ease(.142,.454,stance),1.248,ease(stance,.85,u))
  if(u<1.59)return mix(1.248,.12,ease(.85,1.59,u))
  return .12*(1-ease(1.59,1.86,u))
}

// Time-aware cubic Hermite splines. Match the velocity of the track
// exactly on the last frame in the air and first frame of toe-off.
type Key=[number,Point,Point]
const speed:Point=[-stepLength,0]
const takeoff=onTrack(stance)
const airborne:Key[]=[
  [stance,takeoff,[-273,-58]],
  [.56,[-112,-58],[-89,-192]],
  [.815,[-96,-100],[162,-79]],
  [1.11,[-42,-108],[212,10]],
  [1.43,[38,-101],[225,42]],
  [1.67,[90,-77],[162,199]],
  [1.816,[97,-44],[-68,208]],
  [2,onTrack(0),speed]
]
function step(u:number):Point{
  if(u<=stance)return onTrack(u)
  for(let i=1;i<airborne.length;i++){
    const [from,p,a]=airborne[i-1],[to,q,b]=airborne[i]
    if(u>to)continue
    const dt=to-from,v=(u-from)/dt
    const at=(j:number)=>mix(p[j],q[j],v*v*(3-2*v))+dt*v*(1-v)*((1-v)*a[j]-v*b[j])
    return [at(0),at(1)]
  }
  return onTrack(0)
}
function elevation(u:number){
  if(u<stance)return 170-10.3*(1-(2*u/stance-1)**2)
  return 170+13.5*(1-((2*u-1-stance)/(1-stance))**2)
}
export function stride(t:number,side:number){
  const s=feet(t),ph=phaseAt(s,side)
  const high=elevation(mod(s,1))
  const offset=4.22*Math.cos((ph+.365)*Math.PI)
  const hip:Point=[offset,-high]
  const target=step(ph),angle=pitch(ph)
  const dx=target[0]-hip[0],dy=target[1]-hip[1]
  const reach=Math.hypot(dx,dy)
  const [a,b]=lengths
  const d=Math.min(a+b-.6,reach)
  const along=(a*a-b*b+d*d)/(2*d),away=Math.sqrt(Math.max(0,a*a-along*along))
  const knee:Point=[hip[0]+(along*dx+away*dy)/reach,hip[1]+(along*dy-away*dx)/reach]
  const foot:Point=[hip[0]+dx*d/reach,hip[1]+dy*d/reach]
  const pivot:Point=[foot[0]+ankle*Math.cos(angle)-sole*Math.sin(angle),
    foot[1]+ankle*Math.sin(angle)+sole*Math.cos(angle)]
  const shoulder:Point=[25-offset*1.52,-high-83+Math.sin(ph*Math.PI)*1.4]
  // Drive the arms opposite the legs, with a short lag in the wrist.
  const drive=Math.cos((ph-.734)*Math.PI)
  const arm=-.113+1.044*drive
  const fore=arm+1.36+.247*Math.cos((ph-.95)*Math.PI)
  const elbow:Point=[shoulder[0]+Math.sin(arm)*57,shoulder[1]+Math.cos(arm)*57]
  const hand:Point=[elbow[0]+Math.sin(fore)*51,elbow[1]+Math.cos(fore)*51]
  return {hip,knee,foot,pivot,angle,shoulder,elbow,hand,fore,reach,ph,high,contact:ph<=stance}
}
