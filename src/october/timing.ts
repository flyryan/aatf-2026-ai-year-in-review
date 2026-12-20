import edit from '../../art/october/cues.json' with {type:'json'}
import {length as start} from '../september/timing.ts'

export {start}
export const end=edit.duration
export const length=start+end
export const cuts=edit.shots.map(s=>s.start)
export const ids=edit.shots.map(s=>s.id)
export const at=Object.fromEntries(edit.shots.map(s=>[s.id,s.start]))
export const current=(t:number)=>Math.max(0,cuts.findLastIndex(c=>t+1e-9>=c))

// Moving the interview next to QRH ripples the edit through the scam shot.
// Keep paths, collisions and match cuts in their original stage coordinates.
const shift=edit.shots.map(s=>s.start-(s.stage??s.start))
export const stageTime=(i:number,t:number)=>t-shift[i]

// A still is a complete, readable state, including the results of any experiment.
// Keep these inside the single-shot intervals used by the streaming player.
export const still=[
  4.18,9.6,19.25,27.1,37.4,43.7,49.87,56.93,64.72,71.4,
  78.45,85.85,91.95,98.7,105.14,112.3,120.45,127.8,135.9,144.4,
  152.8,162.8,171.3,178.6,186.85,193.8,201.95,211.1
]
// Half-width of the camera move on either side of a cue. The science sequence
// handles its own changes of scale from the storm to the physics experiment.
export const overlap=[
  0,.72,.89,.93,.55,.78,.8,0,0,0,
  .78,.78,.78,.78,.78,.78,.8,.78,.78,.78,
  .82,.89,.9,.91,.81,.87,.87,1.82
]
