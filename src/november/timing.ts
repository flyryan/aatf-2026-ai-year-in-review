import sheet from '../../art/november/cues.json' with {type:'json'}
import {length as start} from '../october/timing.ts'

// The two desk visits, extra flight over the city and implant close-up
// have live local clocks while the supporting shots wait on the stage.
export {start}
export const presentation=(s:number)=>sheet.inserts.reduce((t,p)=>s>p.at?t+p.seconds:t,s)
export const inserts=sheet.inserts.map(p=>({...p,start:presentation(p.at)}))
const [departure,cityInsert,returnCall,linkInsert]=inserts
export {cityInsert,linkInsert}
export const deskInserts=[departure,returnCall] as const
export function stageTime(t:number){
  let offset=0
  for(const {at,start,seconds} of inserts){
    if(t<=start)break
    if(t<=start+seconds)return at
    offset+=seconds
  }
  return t-offset
}
export const {duration:end,shots}=sheet
export const length=start+end
export const at=Object.fromEntries(shots.map(s=>[s.id,s.start]))
export const shotAt=(t:number)=>Math.max(0,shots.findLastIndex(s=>t+1e-9>=s.start))
export function still(t:number){
  const shot=shots[shotAt(t)]
  return shot.start+shot.hold
}
export const stageStill=(s:number)=>stageTime(still(presentation(s)))
