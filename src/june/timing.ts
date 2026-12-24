import {may} from '../may/timing.ts'
import {ease} from '../overture/paint.ts'

export const june={
  start:may.start+may.end,debug:0,launch:9,stripe:17,ace:28,stop:39,proof:49,lab:60,
  fleet:69,security:79,seam:90,silicon:104,signals:113,end:124
} as const
export const length=june.start+june.end
export const starts=[june.debug,june.launch,june.stripe,june.ace,june.stop,june.proof,june.lab,
  june.fleet,june.security,june.seam,june.silicon,june.signals]

// The moving train, clock and lab share a single action clock. Retiming
// the camera with the mechanics preserves contact and the lens matches.
// The yard interrupts it for nine seconds, between the desk and the station.
export const railCuts=[0,11,24,35,48,58] as const
const aside=9
const musicCuts=[june.launch+aside,june.ace,june.stop,june.proof,june.lab,june.fleet] as const
function retime(seconds:number,from:readonly number[],to:readonly number[]){
  const k=Math.min(from.length-2,Math.max(0,from.findLastIndex(time=>seconds>=time)))
  return to[k]+(seconds-from[k])*(to[k+1]-to[k])/(from[k+1]-from[k])
}
export const railAt=(t:number)=>retime(t,musicCuts,railCuts)
export const onFilm=(action:number)=>retime(action,railCuts,musicCuts)
export const deskAt=(t:number)=>railAt(t+aside)
export const onDesk=(action:number)=>onFilm(action)-aside
// The day in the yard, on June's own clock. Its music has five bars of
// 1.8 s. The drivers turn once every two beats, so each half beat gets
// one stroke of exhaust. The locomotive's nose is eleven metres from the
// bridge at `last`, and the bridge's own lantern clears on the fifth bar.
const bar=onDesk(8.98)
export const driver=.965
export const yardCues={from:onDesk(6.75),bar,stroke:.225,last:24.6,speed:2*Math.PI*driver/.9,
  lamp:bar+7.2,steam:26,to:27.32,still:21.1} as const
export const windowOffset=june.seam-68
export const events={
  toggle:4.9,flow:5.05,ready:7.55,miss:71.12,again:72.22,pull:72.38,reveal:74.68,
  seat:(i:number)=>75.12+.306*i,call:84.56,
  decoded:[115.60,116.59,117.58,118.75],travel:.72,snow:119.72
} as const

export const cues={
  bell:2.1,green:3.6,leave:4.3,flips:[11.75,17.82],hits:[13.80,14.62],returns:[14.20,15.03],
  red:25.54,brake:25.7,halt:28.8,calendar:39.8,hands:43.24,checks:[45.03,45.34,45.65],
  liquid:[[50.42,51.9],[53.49,55.4]],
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

// June 22. Each attack lands sooner after the last. The gaps shrink by a tenth,
// from .94 s to .05 s, and the last one lands as the globe turns into the wheel.
export const landings=[81.3]
for(let gap=.94;gap>.05;gap*=.8994889)landings.push(landings.at(-1)!+gap)
// From 86.6 on a second attack follows between every two, off the beat.
export const waves=landings.flatMap((at,i)=>{
  const wave={at,beat:true,span:.92-.42*i/(landings.length-1)}
  return at<86.6?[wave]:[wave,{...wave,at:at+((landings[i+1]??at+.04)-at)/2,beat:false}]
})
