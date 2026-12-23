import {smooth as ease,sat} from '../stage/math.ts'

// Keep wheel distance, brake, blade, elapsed days and departure on
// one clock. An integral of a smoothstep makes velocity continuous.
export const ramp=(x:number)=>x<=0?0:x>=1?x-.5:x*x*x*(1-.5*x)
export function service(t:number,pilot:boolean){
  const signal=pilot?1-ease(11.17,11.38,t):ease(.95,1.19,t)
  const blade=pilot?1-ease(11.25,11.8,t):ease(1.12,1.72,t)
  const stop=127
  const x=pilot?stop+940*ramp((t-11.75)/1.36):stop-540*ramp((3.05-t)/1.75)
  const day=14*sat((t-6.8)/4.34)
  return {x,signal,blade,day}
}
// The coding train crosses at one steady speed. Claude's paper train comes in
// at exactly this pace and place, and becomes it.
export const coding={y:183,scale:.677,speed:418}
export const crossing=(t:number)=>(.88+t)*coding.speed-356
// The camera holds still until the picture has changed hands, then breathes.
export const zoom=(t:number)=>1.119+.033*Math.sin(.49*ramp(t-.6))
export const descent=(t:number)=>ease(5.62,6.84,t)
// On a phone the upper platform stops right behind the next headline. Its
// lights go down as the lower one comes up into view.
export const upper=(t:number)=>1-ease(.34,.7,descent(t))
