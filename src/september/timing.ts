import edit from '../../art/september/cues.json' with {type:'json'}
import board from '../../art/windmill/cues.json' with {type:'json'}
import {length as start} from '../august/timing.ts'

export {start}
export const bar=(n:number)=>n*60*edit.beats/edit.bpm
export const end=bar(edit.bars)
export const length=start+end
export const cuts=edit.shots.map(s=>bar(s.bar))
export const at=Object.fromEntries(edit.shots.map((s,i)=>[s.id,cuts[i]]))
export const still=[3.76,11.29,17.14,30,34.65,0,101.14,107.61,114.91,121.53,
  128.19,135.56,143.66,149.82,158.01,164.93,172.81,180.43,190.78,198.94]
export const current=(t:number)=>Math.max(0,cuts.findLastIndex(c=>t+1e-9>=c))
// An overlap starts before the next date. The audio and support files use
// the same bar numbers, so the markers stay put through every page turn.
export const overlap=[0,0,0,.89,.82,0,0,.86,.77,.82,.98,0,0,.91,.85,.76,.98,.88,1,0]

// The next page opens from the marble itself. Give it a quarter beat in
// the socket where November resumes, without moving the title or the score.
const lastRoll=board.september.at(-1)!
const settled=lastRoll.at+lastRoll.duration+(60/edit.bpm)/4
export const revealAt=cuts.map((cut,i)=>cut===at.fermat?Math.max(cut-overlap[i],settled):cut-overlap[i])
