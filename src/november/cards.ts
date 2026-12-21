import words from '../../art/november/captions.json' with {type:'json'}
import type {Card} from '../october/cards.ts'
import {shots,still,at} from './timing.ts'

type Change=Card&{at:number}
export const cards=words as Record<string,Card&{follow?:Change,outcome?:Change}>
export const track=shots.flatMap(({id,start})=>{
  const card=cards[id]
  // Keep the feature boundary even though its captions live on their
  // own clock. It ends the bell headline and starts the accessible track.
  const cues=[{id,start,card:card as Card,contact:false}]
  for(const part of [card?.follow,card?.outcome]){
    if(part)cues.push({id,start:start+part.at,card:part,contact:part===card.outcome})
  }
  return cues
})
// Each desk beat has its own frame, even in reduced motion.
export function freeze(t:number){
  for(const id of ['departure','return'] as const){
    const u=t-at[id]
    if(u<0||u>=words[id].outcome.at)continue
    if(id==='departure')return at[id]+(u<words[id].follow.at?4.89:7.96)
    return at[id]+(u<words[id].follow.at?3.25:7.92)
  }
  return still(t)
}
