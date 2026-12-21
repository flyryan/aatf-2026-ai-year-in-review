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
  8.86,4.6,6.53,6.1,3.7,4.87,4.93,5.72,5.4,
  5.45,5.85,4.95,5.7,5.14,5.3,6.45,5.8,6.9,6.4,
  6.8,8.8,7.3,5.6,6.85,5.8,6.95,12.8
].map((offset,i)=>cuts[i]+offset)
// Half-width of the camera move on either side of a cue. The science sequence
// handles its own changes of scale from the storm to the physics experiment.
export const overlap=[
  0,.72,.89,0,.78,.8,0,0,0,
  .78,.78,.78,.78,.78,.78,.8,.78,.78,.78,
  .82,.89,.9,.91,.81,.87,.87,1.82
]
