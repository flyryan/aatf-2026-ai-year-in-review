import {ease} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'
import drive from './press-drive.json' with {type:'json'}

// The score uses the same drive and acceleration curve as both gears.
const {motorStart,firstContact,feedDuration,coast,initialRate,lines,linesPerTurn}=drive
const runUp=firstContact-motorStart
const meanRate=(lines-1)/feedDuration
export const stop=firstContact+feedDuration+coast
export function feed(t:number){
  if(t<firstContact)return 0
  const u=sat((t-firstContact)/feedDuration)
  return 1+(lines-1)*(initialRate*u+(1-initialRate)*u*u)
}

// Integrate the spin-up and coast so the shaft never jumps a whole
// tooth when the counter makes its first step from zero to one.
export function gearAngle(t:number){
  const start=sat((t-motorStart)/runUp)
  const brake=sat((t-firstContact-feedDuration)/coast)
  const before=meanRate*initialRate*runUp*start*start/2
  const after=meanRate*(2-initialRate)*coast*brake*(1-brake/2)
  return (before+Math.max(0,feed(t)-1)+after)*2*Math.PI/linesPerTurn
}
export const fixCount=(t:number)=>Math.floor(feed(t)+1e-8)
export function roller(t:number){
  if(t<firstContact)return ease(firstContact-.12,firstContact,t)
  const total=feed(t)
  const at=fixCount(t)
  return at+ease(.34,1,total-at)
}
export function wheel(t:number,unit:number){
  const k=roller(t)/unit,r=Math.floor(k)
  return r%10+Math.max(0,1-(1-k+r)*unit)
}
