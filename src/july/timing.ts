import {length as start,ramp} from '../june/timing.ts'
import {ease,windowed} from '../overture/paint.ts'

export const july={start,train:0,finals:7,pitch:14,math:20,breach:28,trace:36,
  local:43,weights:50,letter:57.5,sol:64,replay:71,end:82} as const
export const length=start+july.end
export const beat=60/132
export const signalAt=beat*3
export const leave=beat*4
export const results=[18,22,26].map(k=>k*beat)
export const kicks=[33,35,37,39,41].map(k=>k*beat)
export const travel=(t:number)=>541.2*ramp(t-leave,3.05)
export const marks=[0,7,14,20,28,36,43,50,57.5,64,71,july.end] as const
// Out of the window of the hall and over the roofs to the letter. By then
// Kimi's grid has stood complete for two and a half seconds.
export const leaving=[55.64,58.11] as const
export const exposure=(at:number,next:number)=>{
  const from=at===0?.68:at+.035
  return {from,full:from+.344,until:next===july.end?next:next-.39,hidden:next===july.end?next+1:next-.03}
}

export const dimmer=(t:number)=>windowed(t,26.54,28.66,35.91,42.9)
