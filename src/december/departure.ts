import {mix,smooth as ease} from '../stage/math.ts'
// Illustrate the published lower bound. There isn't an exact throughput
// number for either build. The two strips have equal pitch and run time.
export const pitch=64
export const pickup=8.32
export const distance=(t:number,fast:boolean)=>(t-pickup)*pitch*4*(fast?1.3:1)
export const join=9.6
export const expansion=(t:number)=>Math.exp(.071*t+.018*t*t)
export function star(t:number){
  const u=ease(pickup,join-.05,t),run=Math.max(0,t-pickup)
  return {
    x:distance(t,true)*(1-u),
    y:132*(1-u)-67*Math.sin(Math.PI*u),
    radius:11+u*32+Math.pow(Math.min(1,run/1.28),6)*72
  }
}
