import {mix,smooth} from '../stage/math.ts'
import {libraryCamera,travel} from './camera.ts'
import {chamber} from './chamber.ts'

// One unit is the radius of the pool Skunky is leaning over. The camera
// starts under its centre and finishes looking across it from the gallery.
export const surfaceTime=30.68,settled=33.31
// The painting takes over from the room in space at the end. Beside the painted stage the
// room has bays and a rib of its own, which turn into the painting while the camera stops.
export const homing=[32.8,33.29] as const
export const reach=3.42
const root=Math.sqrt(reach*reach-1)
export const lens=278*root,level=(36/278)*root,horizon=468-36*reach
export const throat=.109,shaft=1.83

// The same signed distance drives the tunnel and the room. In the
// library +Y is towards the book stacks. Here +Y is towards the dome.
export function altitude(t:number){
  const distance=travel(t,[[29,.29],[29.24,.094],[29.5,-.437],[29.77,-.903],
    [30,-1.282],[30.24,-1.591],[30.42,-1.754],[30.55,-1.807],
    [surfaceTime,-shaft],[30.92,-shaft-.149*throat],[31.36,-shaft-.305*throat],
    [32.28,-shaft-.396*throat],[settled,-shaft-level*throat]])
  return -(distance+shaft)/throat
}

// Invert the final painting's perspective at ground level. This gives
// every stanchion, both paws and the foreground lip a fixed 3D position.
export function post(a:number,height:number){
  const d=lens*level/(468+41*Math.sin(a)-horizon)
  return {x:284*Math.cos(a)*d/lens,y:height*d/lens,z:reach-d}
}

export function ascent(w:number,h:number,t:number){
  const q=chamber(w,h,Math.max(t,settled))
  const a=Math.acos((q.pawX-q.X)/q.railX)
  const paw=post(a,q.railHeight/q.S)
  const r=Math.hypot(paw.x,paw.z),to=Math.hypot(paw.x,reach-paw.z)
  const orbit=travel(t,[[surfaceTime,0],[31.03,.042],[31.51,.271],[31.95,.534],
    [32.48,.841],[32.94,.979],[settled,1]])
  const d=travel(t,[[surfaceTime,r],[31.18,r+.05],[31.76,r+.28],[32.37,to-.485],
    [32.93,to-.055],[settled,to]])
  const end=Math.atan2(paw.x,reach-paw.z)
  const bearing=mix(Math.atan2(paw.x,-paw.z),end,orbit)
  const x=paw.x-d*Math.sin(bearing),z=paw.z+d*Math.cos(bearing)
  const y=altitude(t)
  const cam=libraryCamera(t,w/h)
  const base=h*.5/Math.tan(cam.fov*Math.PI/360)
  const gliding=smooth(30.01,30.84,t)
  const f=mix(base,d*lens*q.S/to,gliding)
  const pitch=travel(t,[[30.01,Math.PI/2],[30.26,1.334],[30.49,.813],
    [surfaceTime,.393],[30.92,.195],[31.38,.012],[31.97,-.061],[settled,0]])
  const drift=travel(t,[[30.22,0],[30.87,.087],[31.75,.149],[32.37,.179],[settled,end]])
  const yaw=bearing-drift
  const pan=smooth(29.3,30.79,t)
  let u=mix(w*(.5+.119*(1-q.phone)*pan),q.X,smooth(30.85,32.87,t))
  let v=mix(h*(.5+(.071+.059*q.phone)*pan),q.Y-(468-horizon)*q.S,smooth(31.17,settled,t))
  const cp=Math.cos(pitch),sp=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw)
  // The narrow crop would otherwise lose the actor halfway around
  // the rail. Shift the film plane, keeping the physical move intact.
  const scale=f/(d*cp*Math.cos(drift)+(paw.y-y)*sp)
  const hand=d*Math.sin(drift)*scale
  const gripHeight=v-scale*((paw.y-y)*cp-d*Math.cos(drift)*sp)
  const frame=travel(t,[[30.42,.735*h],[30.83,.712*h],[31.82,.645*h],[settled,q.pawY]])
  v+=(frame-gripHeight)*smooth(1.48,2.2,w/h)*smooth(30.16,30.69,t)
  const target=mix(.477*w,q.pawX,smooth(31.18,settled,t))
  u=mix(u,target-hand,q.phone*smooth(30.01,30.64,t))
  u-=w*.073*(1-q.phone)*smooth(31.04,32.44,t)*(1-smooth(32.46,settled,t))
  return {x,y,z,u,v,f,cy,sy,cp,sp,pitch,yaw,w,h,paw,a,q,orbit,d,to}
}
export type Ascent=ReturnType<typeof ascent>

// Screen-right is (cos yaw,0,sin yaw). Returning the signed depth lets
// the rail clip behind the lens while the camera passes over it.
export function project(eye:Ascent,X:number,Y:number,Z:number){
  const {x,y,z,sy,cy,cp,sp,f,u,v}=eye
  const along=(X-x)*sy-(Z-z)*cy
  const d=along*cp+(Y-y)*sp
  const k=f/Math.max(.0001,d)
  return {x:u+k*((X-x)*cy+(Z-z)*sy),y:v-k*((Y-y)*cp-along*sp),d,k}
}
