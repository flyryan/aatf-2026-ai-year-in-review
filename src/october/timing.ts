import edit from '../../art/october/cues.json' with {type:'json'}
import {length as start} from '../september/timing.ts'

export {start}
export const end=edit.duration
export const length=start+end
export const cuts=edit.shots.map(s=>s.start)
export const ids=edit.shots.map(s=>s.id)
export const at=Object.fromEntries(edit.shots.map(s=>[s.id,s.start]))
export const current=(t:number)=>Math.max(0,cuts.findLastIndex(c=>t+1e-9>=c))

// Stage time keeps the artwork and foley locked to their own coordinates
// when shots are lengthened or a scene moves into another month.
export const stageAt=Object.fromEntries(edit.shots.map(s=>[s.id,s.stage??s.start]))
const shift=edit.shots.map(s=>s.start-stageAt[s.id])
export const stageTime=(i:number,t:number)=>t-shift[i]

// A still is a complete, readable state, including the results of any experiment.
// Pick offsets within the take so recutting earlier shots cannot move them.
export const still=[
  8.86,4.6,4.3,12.31,7.06,9.55,6.53,5.98,12.42,6.82,
  6.74,6.8,7.1,7.14,5.45,5.85,4.95,5.7,5.14,8.4,
  5.8,7.10,10.20,6.8,8.8,18.7,5.6,9.85,5.08,12.8
].map((offset,i)=>cuts[i]+offset)
// Half-width of the camera move on either side of a cue. Zero here means
// the cuts share one camera, as in the library and the science sequence.
export const overlap=[
  0,.72,.89,0,0,0,0,0,0,.78,
  .8,0,0,0,.78,.78,.78,.78,.78,.8,
  .78,.78,.78,.82,.89,.9,.91,.81,.87,1.82
]
