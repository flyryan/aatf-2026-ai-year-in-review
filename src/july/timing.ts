import {length as start,ramp} from '../june/timing.ts'
import {ease,mix,windowed} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'
import {type Move,solvedAt} from '../march/turn.ts'
import {crossingSeconds} from '../march/route.ts'

export const july={start,train:0,finals:7,pitch:14,math:20,breach:28,trace:36,
  alliance:43,weights:50,letter:56,sol:64,replay:71,end:80} as const
export const length=start+july.end
export const beat=60/132
export const signalAt=beat*3
export const leave=beat*4
export const results=[18,22,26].map(k=>k*beat)
export const kicks=[33,35,37,39,41].map(k=>k*beat)
export const travel=(t:number)=>541.2*ramp(t-leave,3.05)
export const morning=76.9
export const marks=[0,7,14,20,28,36,43,50,56,64,71,80] as const
export const exposure=(at:number,next:number)=>{
  const from=at===0?.68:at+.035
  return {from,full:from+.344,until:next===july.end?next:next-.39,hidden:next===july.end?next+1:next-.03}
}

// Wall time is deliberately discarded. Use the visitor’s two actions in
// their original order, in time with a single fixed orchestral recording.
export function moves(recorded:Move[]):Move[]{
  const first=recorded[0]?.action??'release'
  return [{at:0,action:first},{at:2*beat,action:first==='release'?'turn':'release'}]
}

// A release takes longer than a turn. If release comes second, fit its
// approach between the second latch and the downbeat for the crossing.
// Both latches, both joints and the final catch now meet the same audio.
const finish=solvedAt(moves([]))
export function replayTime(sequence:Move[],seconds:number){
  const extra=solvedAt(sequence)-finish
  return seconds+extra*ease(sequence[1].at,finish-crossingSeconds,seconds)
}

// Every mark has a place on both the stone floor and the time axis.
// First recover the earliest records, then progressively fill the gaps.
export const records=17000
export function readback(t:number){
  return sat((t-36.31)/5.22)
}
export const recovered=(t:number)=>Math.floor(records*ease(0,1,readback(t)))
export function between(t:number,at:number,end:number){
  return mix(0,1,sat((t-at)/(end-at)))
}
export const dimmer=(t:number)=>windowed(t,26.54,28.66,35.91,42.9)
