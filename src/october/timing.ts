import edit from '../../art/october/cues.json' with {type:'json'}
import {length as start} from '../september/timing.ts'

export {start}
export const end=edit.duration
export const length=start+end
export const cuts=edit.shots.map(s=>s.start)
export const ids=edit.shots.map(s=>s.id)
export const at=Object.fromEntries(edit.shots.map(s=>[s.id,s.start]))
export const current=(t:number)=>Math.max(0,cuts.findLastIndex(c=>t+1e-9>=c))

// From the patient onward the artwork keeps its original stage clock.
// Keep paths, collisions and match cuts in their original stage coordinates.
const shift=edit.shots.map(s=>s.start-(s.stage??s.start))
export const stageTime=(i:number,t:number)=>t-shift[i]

// A still is a complete, readable state, including the results of any experiment.
// Keep these inside the single-shot intervals used by the streaming player.
export const still=[
  4.18,9.6,18.53,27.1,33.7,39.87,46.93,54.72,61.4,
  68.45,75.85,81.95,88.7,95.14,102.3,110.45,117.8,125.9,134.4,
  142.8,152.8,161.3,168.6,176.85,183.8,191.95,201.1
]
// Half-width of the camera move on either side of a cue. The science sequence
// handles its own changes of scale from the storm to the physics experiment.
export const overlap=[
  0,.72,.89,0,.78,.8,0,0,0,
  .78,.78,.78,.78,.78,.78,.8,.78,.78,.78,
  .82,.89,.9,.91,.81,.87,.87,1.82
]
