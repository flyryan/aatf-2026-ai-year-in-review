import {Vector2} from 'three'
import {mix,smooth} from '../stage/math.ts'
import {hits} from './cues.ts'
import recording from '../../art/astra/voice.json' with {type:'json'}

// The two envelopes come from the isolated hydrophone track. Sampling
// them by score time also works in a silent render or after a seek.
const phrases=recording.blocks.map(({cue,rms,centroid})=>{
  const start=hits[cue as 'breach'|'song'][0]
  const peak=Math.max(...rms)
  return {start,rms,centroid,peak}
})

export function colourAt(t:number,to:Vector2){
  for(const {start,rms,centroid,peak} of phrases){
    const index=(t-start)*recording.rate
    if(index<=1e-8||index>=rms.length-1-1e-8)continue
    const i=Math.floor(index)
    const alpha=index-i
    const pressure=mix(rms[i],rms[i+1],alpha)/peak
    const frequency=mix(centroid[i],centroid[i+1],alpha)
    return to.set(pressure,smooth(185,359,frequency))
  }
  return to.set(0,0)
}
