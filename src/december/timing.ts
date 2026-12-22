import clock from '../../art/december/cues.json' with {type:'json'}
import words from '../../art/december/captions.json' with {type:'json'}
import {length as start} from '../november/timing.ts'
import type {Card} from '../october/cards.ts'

export {start}
export type Id=keyof typeof words
export const {duration:end,slots}=clock
export const length=start+end
export const shots=clock.shots as (typeof clock.shots[number]&{id:Id})[]
export const cards:Record<Id,Card&{follow?:Card&{at:number}}>=words
export const at=Object.fromEntries(shots.map(s=>[s.id,s.start])) as Record<Id,number>
export const beat=60/clock.bpm
export const bar=beat*clock.beats
export const shotAt=(t:number)=>Math.max(0,shots.findLastIndex(s=>t+1e-9>=s.start))
export const track=shots.flatMap(({id,start,hold})=>{
  const {follow,...card}=cards[id]
  const entries=[{id,start,card,still:start+(follow?follow.at*.72:hold)}]
  if(follow)entries.push({id,start:start+follow.at,card:follow,still:start+hold})
  return entries
})
export const captionAt=(t:number)=>Math.max(0,track.findLastIndex(s=>t+1e-9>=s.start))

// The guest film owns this splice. With no print supplied, both edges
// meet on the same sample. Its duration cannot delay the December 21 opener.
export const guestAt=at.pretraining
export function splice(t:number,seconds=0){
  if(!Number.isFinite(seconds)||seconds<0||seconds>slots[0].maxSeconds!)throw Error('Guest film may run up to one minute')
  if(t<guestAt)return {cut:'december',time:t} as const
  if(t<guestAt+seconds)return {cut:'opus',time:t-guestAt} as const
  return {cut:'december',time:t-seconds} as const
}
