import {ease,mix,pulse} from '../overture/paint.ts'
import {fold} from './timing.ts'

export type Vec=[x:number,y:number,z:number]
export type Side=-1|1
export const across=132,span=2*across
const turn=.156,tilt=.473
const cy=Math.cos(turn),sy=Math.sin(turn),cp=Math.cos(tilt),sp=Math.sin(tilt)

// Work in table coordinates. Positive y points towards the front edge and
// positive z is height above the wood. Arms, jaws and fabric share a lens.
export function project([x,y,z]:Vec){
  const depth=x*sy+y*cy
  const scale=1600/(1600-depth*cp-z*sp)
  return {x:(x*cy-y*sy)*scale,y:(depth*sp-z*cp)*scale,k:scale}
}

// One strip of towel at a time. Distance s along the fabric is conserved
// around the bend. The radius contracts to half a double hem at rest.
export function strip(t:number,u:number){
  const time=Math.min(1,Math.max(0,(t-fold.lift)/(fold.land-fold.lift)))
  // Immediate pickup, then slow through the high arc as the wrists turn.
  const f=time+.044*Math.sin(2*Math.PI*time)
  const slack=1-u*u
  const phase=f-.064*slack*Math.sin(Math.PI*f)
  const arc=Math.PI*phase
  const radius=3.25+21*Math.sin(arc)
  const length=radius*arc
  const hinge=span-across*ease(-.078,.407,phase)*ease(0,.064,phase)-length/2
  const rise=Math.sin(arc)
  const kick=2*pulse(t,fold.land+.13,.109)
  const ripple=(2.3*Math.sin(14*u+.8)+1.1*Math.cos(23*u)+.82*Math.sin(32*u-.9))
  return (s:number):Vec=>{
    const top=s/span,bend=Math.max(0,s-hinge)
    const a=Math.min(bend/radius,arc),straight=Math.max(0,bend-length)
    const y=across-Math.min(s,hinge)-radius*Math.sin(a)-straight*Math.cos(arc)
    const z=radius*(1-Math.cos(a))+straight*rise
    // A little slack between the grippers. Its centre lags the corners
    // and touches down first. The edge on the table stays put.
    const billow=slack*rise*top**2
    const sag=.242*slack*top**2*rise
    const puckers=1.3*Math.cos(12*u+.018*s)+.67*Math.cos(23*u-.036*s)
    const indent=ease(.62,1,Math.abs(u))*ease(.42,1,top)*rise
    return [u*(across-6.6*rise*top**2)+.72*Math.sin(.04*s+2*u),
      y+1.16*Math.sin(8*u+2*top)+billow*10+1.13*indent*ripple,
      3+z*(1-sag)+puckers+(.42+rise)*top**3*(ripple*.59+indent*1.45)+kick*top**6]
  }
}

export const add=(a:Vec,b:Vec,k=1):Vec=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const dot=(a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const upper=125,lower=127,tool=68
export function arm(t:number,side:Side){
  const arrive=ease(fold.reach,fold.pinch-.06,t)
  const leave=ease(fold.clear,fold.rest,t)
  const open=1-ease(fold.pinch-.29,fold.pinch,t)+ease(fold.release-.05,fold.release+.22,t)
  const p=strip(t,side)(span)
  const contact:Vec=[
    mix(145*side,p[0],arrive)+leave*side*19,
    mix(-68,p[1],arrive)-leave*108,
    p[2]+(1-arrive)*74+leave*91+10*Math.sin(Math.PI*leave)]
  const lean=.44-.245*ease(3.14,4.67,t)-.08*ease(5.12,6.94,t)+.263*leave
  const dy=-.153*contact[1]/across
  const wrist=add(contact,[side*Math.sin(lean),dy,Math.sqrt(Math.cos(lean)**2-dy*dy)],tool)
  const foot:Vec=[side*227,13,0]
  const shoulder=add(foot,[0,0,54])
  // The two fixed-length links intersect on a circle. Pick the elbow on
  // that circle nearest the outward-up pole, without swapping IK branches.
  const d=add(wrist,shoulder,-1),distance=Math.hypot(...d)
  const axis:Vec=[d[0]/distance,d[1]/distance,d[2]/distance]
  const pole:Vec=[side*(.27-.485*ease(4.9,6.94,t)+.37*leave),-.29,1]
  const guide=add(pole,axis,-dot(pole,axis))
  const along=(upper**2-lower**2+distance**2)/(2*distance)
  const elbow=add(add(shoulder,axis,along),guide,Math.sqrt(upper**2-along**2)/Math.hypot(...guide))
  return {foot,shoulder,elbow,wrist,contact,open,side}
}

export type Arm=ReturnType<typeof arm>
