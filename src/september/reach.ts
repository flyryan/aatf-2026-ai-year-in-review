import {ease,windowed,type Point} from '../overture/paint.ts'
import {travel} from './camera.ts'

export const contact=170.01,release=172.03,impact=172.519
export const location:Point=[169,27]
export const scale=.315,upper=52,lower=55.5
export const axis:Point=[301,423]
export const bin:Point=[364,219],stand:Point=[314,207]

// The viewer sees 9 units of depth on a 24-unit radius. The hinge is
// tangent to the circle a little behind its rightmost point. Coordinates
// in the kitchen are right, towards the camera, and up.
export const radius=24
const elevation=9/radius,level=Math.sqrt(1-elevation**2)
const back=.43,right=Math.sqrt(1-back**2)
export const skirt=8/level
export function lidView(open:number){
  const swing=1.91*open,cs=Math.cos(swing),sn=Math.sin(swing)
  // Radial distance from the centre towards the hinge, distance along
  // the pin, and height above the bottom of the metal skirt.
  function point(radial:number,across:number,height:number):Point{
    const along=radius+(radial-radius)*cs+height*sn
    const z=(radius-radial)*sn+height*cs
    return [along*right+across*back,(across*right-along*back)*elevation-z*level]
  }
  const nx=right*sn,ny=-back*sn*elevation-level*cs
  // The projected cylinder has a full-width major axis. Only its minor
  // axis vanishes at grazing incidence. Its wall is then at full height.
  const depth=radius*(elevation*cs-level*back*sn)
  const angle=Math.atan2(nx,-ny),wall=skirt*Math.hypot(nx,ny)
  return {point,angle,wall,depth,cap:depth>=0?-wall:0}
}

export function retrieve(t:number){
  // One fixed-length two-link arm. Solve from the wrist back to the
  // elbow, choosing the side below the forearm throughout the lift.
  const lean=travel(t,[[167.29,-.102],[168.64,-.084],[169.97,.146],[170.39,.087],
    [171.84,.292],[172.14,.302],[172.76,.254],[174.18,-.064],[176,-.096]])
  const pitch=travel(t,[[167.45,.08],[168.65,.235],[169.94,.119],[171,.025],
    [171.76,-.258],[172.51,.039],[172.95,.028],[174.27,-.15]])
  const [px,py]=axis
  const dx=239-px,dy=239-py,cs=Math.cos(lean),sn=Math.sin(lean)
  const shoulder:Point=[location[0]+scale*(px+cs*dx-sn*dy),location[1]+scale*(py+sn*dx+cs*dy)]
  const hold=windowed(t,169.77,contact,171.957,172.124)
  const x=travel(t,[[167.29,261],[168.81,267],[169.58,306],[contact,stand[0]],
    [170.21,314],[170.67,318],[171.36,345],[171.89,bin[0]],[172.23,bin[0]],
    [172.89,358],[173.71,283],[174.36,267],[175.9,269]])
  const y=travel(t,[[167.3,201],[168.81,199],[169.43,175],[contact,stand[1]-19],
    [170.14,188],[170.78,144],[171.34,134],[171.92,158],[172.28,158],
    [172.91,142],[173.49,158],[174.19,200],[176,202]])
  const roll=travel(t,[[167.45,1.36],[168.81,1.15],[169.73,-.14],[contact,0],[170.23,-.003],
    [170.86,.077],[171.67,-.079],[release,0],[172.33,-.113],[173,-.235],[174.29,1.21]])
  const wrist:Point=[x-17*Math.cos(roll),y-17*Math.sin(roll)]
  const u=wrist[0]-shoulder[0],v=wrist[1]-shoulder[1]
  const d=Math.hypot(u,v)
  const foot=(upper*upper-lower*lower+d*d)/(2*d)
  const side=Math.sqrt(Math.max(0,upper*upper-foot*foot))
  const elbow:Point=[shoulder[0]+(u*foot-v*side)/d,shoulder[1]+(v*foot+u*side)/d]
  const fall=Math.min(1,Math.max(0,(t-release)/(impact-release)))
  const inHand=t>=contact&&t<release
  const carton:Point=t<contact?[stand[0],stand[1]-19]:inHand?[x,y]:[bin[0]+.73*fall,158+121*fall*fall]
  const angle=inHand?roll:fall*.39
  const lid=ease(171.05,171.54,t)-ease(172.94,173.404,t)
  return {shoulder,elbow,wrist,lean,pitch,roll,hold,lid,carton,angle,fall}
}
