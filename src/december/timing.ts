import clock from '../../art/december/cues.json' with {type:'json'}
import words from '../../art/december/captions.json' with {type:'json'}
import {length as start} from '../november/timing.ts'
import {smooth} from '../stage/math.ts'
import {prelude} from '../opus/cues.ts'
import type {Card} from '../october/cards.ts'

export {start}
export type Id=keyof typeof words
export const {duration:end,slots}=clock
export const length=start+end
export const shots=clock.shots as (typeof clock.shots[number]&{id:Id})[]
// A caption can hand over to a second one, and that to a third. Every `at`
// counts from the start of the shot. `still` is the picture that stands for it
// without motion, where the usual moment isn't the best one.
export type Copy=Card&{still?:number,follow?:Copy&{at:number}}
export const cards:Record<Id,Copy>=words
export const at=Object.fromEntries(shots.map(s=>[s.id,s.start])) as Record<Id,number>
// How long before its cut a scene starts to fade in.
export const fade={planet:.23,waymo:.23,lyria:.18,agents:.22,wedding:.22}
// This far into `qwen`, Skunky's portrait for `edit` is cut into its layers.
export const slicing=6.3
export const beat=60/clock.bpm
export const bar=beat*clock.beats
export const shotAt=(t:number)=>Math.max(0,shots.findLastIndex(s=>t+1e-9>=s.start))
export const track=shots.flatMap(({id,start,hold})=>{
  const entries:{id:Id,start:number,card:Card,still:number}[]=[]
  let from=0,copy:Copy|undefined=cards[id]
  while(copy){
    const {follow,still,...card}:Copy=copy
    entries.push({id,start:start+from,card,still:start+(still??(follow?from+(follow.at-from)*.72:hold))})
    from=follow?.at??0;copy=follow
  }
  return entries
})
export const captionAt=(t:number)=>Math.max(0,track.findLastIndex(s=>t+1e-9>=s.start))

// Astra and Claude each made a film that fills the frame. The chapter
// draws no headline or shade over either of them.
export function cutAt(t:number){
  if(t<at.astra)return 'opening'
  if(t<at.scanner)return 'astra'
  return t<at.opus||t>=at.pretraining?'chapter':'opus'
}
// Beat 0 of Claude's film. One bar of its picture comes before it.
export const poem=at.opus+prelude
// Both edges of Claude's film are hard cuts. The media clock can come back
// a few microseconds short of one after a seek. Land on the new picture,
// and ask for its art from the same instant.
export const near=.0005
export const land=(t:number)=>[at.opus,at.pretraining].find(cut=>Math.abs(t-cut)<near)??t
// Claude's film folds the station up around its train and plays on over the cut
// until the two pictures match. Where it can't, the station comes through its
// last frame on the cut itself.
export const clearing=(t:number,late=0)=>t<at.pretraining?0:1-smooth(late?late-.2:-.04,late||.2,t-at.pretraining)
// The headline and the shade behind it wait for that.
export const settling=(t:number)=>smooth(.06,.56,t-at.pretraining)
export const unveiled=.44
