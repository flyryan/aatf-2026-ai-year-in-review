import {ease,mix} from '../overture/paint.ts'
import {events} from './timing.ts'

// Playback of a recorded typing session. AATF's example sentence recalls
// the May windmill. It isn't a transcript of one of the study volunteers.
const words=['Make','it','snow','again.'] as const
export const recording=words.map((word,i)=>({
  word,at:events.decoded[i],start:events.decoded[i]-events.travel
}))
export const decoded=(t:number)=>recording.filter(p=>t>=p.at).map(p=>p.word).join(' ')
export const windmillTime=(t:number)=>4.5+(t-events.snow)*1.42

// Fit the sentence on a single line horizontally before closing the
// line spacing. This keeps both rows readable while the film comes in.
export function sentenceLayout(t:number){
  const align=ease(119.18,119.66,t),settle=ease(119.44,119.97,t)
  const x=mix(19,13,align),em=mix(31,19,align)
  return {em,x,y:mix(109,185,settle),x2:x+align*8*19*.6,y2:mix(149,185,settle)}
}
