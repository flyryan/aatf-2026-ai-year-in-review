import {may} from '../may/timing.ts'
import {ease} from '../overture/paint.ts'

export const june={
  start:may.start+may.end,launch:0,ace:11,stop:24,proof:35,lab:48,case:58,seam:68,silicon:82,end:92
} as const
export const length=june.start+june.end
export const starts=[june.launch,june.ace,june.stop,june.proof,june.lab,june.case,june.seam,june.silicon]
export const cues={
  bell:2.1,green:3.6,leave:4.3,flips:[11.75,17.82],hits:[13.80,14.62],returns:[14.20,15.03],
  red:25.54,brake:25.7,halt:28.8,calendar:39.8,hands:43.24,checks:[45.03,45.34,45.65],
  liquid:[[50.42,51.9],[53.49,55.4]],missing:60.44,confirmed:64.30,
  pedal:69.8,period:.25,release:75.8,tally:73.06,thread:77.3,lamp:81.34,trace:84.25,spread:86.5,lit:89.5,resolve:90.25
} as const

// Integrate the ease-in speed rather than accelerating in steps.
// Signed distance drives the wheel cranks and the track sleepers.
export function ramp(x:number,dt:number){
  if(x<=0)return 0
  if(x>=dt)return x-.5*dt
  const u=x/dt
  return dt*u**3*(1-.5*u)
}
export const departDistance=(t:number)=>ramp(t-cues.leave,3.47)*494
export const stationDistance=(t:number)=>259*(ramp(t-cues.brake,cues.halt-cues.brake)-t+cues.halt-.5*(cues.halt-cues.brake))

export function stitchAt(t:number){
  const count=(cues.release-cues.pedal)/cues.period
  const clock=Math.max(0,Math.min(count,(t-cues.pedal)/cues.period))
  const i=Math.floor(clock),phase=clock-i
  // The needle enters before the feed dogs advance. Cloth sits still
  // until the needle clears it, and each finished stitch moves with it.
  return {i,phase,count,depth:Math.sin(Math.PI*phase)**2,
    run:i+ease(.73,1,phase),raised:ease(cues.release,cues.release+.42,t)}
}
