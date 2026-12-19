import cues from '../../art/windmill/cues.json' with {type:'json'}
import {sequence,sample,still} from './replay.ts'

export type Chapter=keyof typeof cues
export const bellAt=cues.august.at(-1)!.at+cues.august.at(-1)!.duration

// The score and the film read the same cue sheet. Only the time changes.
// The wheel positions, legal destinations and bell strikes all come from
// the same moves as the playable game. No history is needed to seek.
export function position(chapter:Chapter,t:number,low=false){
  const events=cues[chapter]
  const first=sequence[events[0].move-1]
  if(low)return still(sequence[events.at(-1)!.move-1].after)
  const cue=events.findLast(event=>event.at<=t)
  if(!cue)return still(first.before,t)
  const step=sequence[cue.move-1]
  const elapsed=t-cue.at
  // Compare the absolute cue boundary, including on an exact-frame seek.
  const clock=t<cue.at+cue.duration?step.duration*elapsed/cue.duration:
    step.duration+Math.max(0,t-(cue.at+cue.duration))
  return sample(step,clock,t)
}

export function contact(chapter:Chapter,t:number){
  // Keep the fingertip down for a few frames as the mechanism engages.
  const cue=cues[chapter].find(e=>t>=e.at-e.lead&&t<e.at+e.lead*.25)
  if(cue)return {step:sequence[cue.move-1],phase:.8+.8*(t-cue.at)/cue.lead}
}
