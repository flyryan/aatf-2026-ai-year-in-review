import sheet from '../../art/november/cues.json' with {type:'json'}
import {length as start} from '../october/timing.ts'

// All of the new animation runs on the same November clock. The feature
// nested within it keeps its own shot, interview and sound coordinates.
export {start}
export const {duration:end,shots}=sheet
export const length=start+end
export const at=Object.fromEntries(shots.map(s=>[s.id,s.start]))
export const shotAt=(t:number)=>Math.max(0,shots.findLastIndex(s=>t+1e-9>=s.start))
export function still(t:number){
  const shot=shots[shotAt(t)]
  return shot.start+shot.hold
}
