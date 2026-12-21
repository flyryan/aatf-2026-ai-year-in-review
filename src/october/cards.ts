import cards from '../../art/october/captions.json' with {type:'json'}
import {start,cuts,ids,still} from './timing.ts'

export type Card={
  stamp:string,lines:string[],action:string,quiet?:boolean,creditLine?:string,
  detail?:string[],detailAt?:number,poem?:string[]
}
type Story=Card&{follow?:Card&{at:number}}
export const titles=ids.map(id=>(cards as Record<string,Story>)[id])

// Long continuous shots can change the caption without resetting the
// camera or introducing an extra cut in Sources or the music.
export const track=titles.flatMap(({follow,...card},shot)=>{
  const at=cuts[shot]
  const first={at,card,shot,hold:follow?(at+follow.at)/2:still[shot]}
  return follow?[first,{at:follow.at,card:follow,shot,hold:still[shot]}]:[first]
})
export const captionAt=(t:number)=>Math.max(0,track.findLastIndex(c=>t+1e-9>=c.at))
export const descriptions:[number,string][]=track.map(({at,card})=>{
  const {stamp,lines,action,creditLine,detail=[],poem}=card
  return [start+at,[
    stamp.replaceAll('  ·  ','. ')+'.',lines.map(s=>s.replace(/^[*+]/,'')).join(' '),
    creditLine&&creditLine+'.',detail.join(' '),action,poem?.join('\n')
  ].filter(Boolean).join(' ')] as [number,string]
})
