import {smooth} from '../stage/math.ts'
import arrangement from '../../art/astra/pulse.json' with {type:'json'}

// One sixteenth is 4,800 samples, or six frames of the 60 fps master.
// The orchestra, foley and animation all read the same attack positions.
export const step=60/arrangement.bpm/arrangement.division
export const duration=arrangement.bars*arrangement.beatsPerBar*60/arrangement.bpm
export const {pitches}=arrangement
type Part=keyof typeof arrangement.beats
export const hits=Object.fromEntries(Object.entries(arrangement.beats)
  .map(([name,seq])=>[name,seq.map(i=>i*60/(arrangement.division*arrangement.bpm))])) as Record<Part,number[]>

export const caption='GPT-6.3 Astra could follow sound and motion together in a video.'
export const credit='GPT-6.3 Astra was given 6 hours to make this sequence on its own.'
export const cues:[number,string][]=[
  [0,'December 11, 2026. '+caption+' '+credit],
  [2.4,'Skunky taps five notes on the rim of his glass.'],
  [5.6,'Five drops of water play the rhythm back to him.'],
  [9.6,'Inside the last drop, the bells of a snowy city take up the tune.'],
  [16,'A night train plays the tracks like a xylophone.'],
  [24,'The cables of a bridge sing like harp strings.'],
  [32,'Light dives beneath the water.'],
  [35.2,'A whale made of light rises over the city.'],
  [44.8,'The whale sings the five notes back.'],
  [51.2,'Back at the desk, the last drop lands on Skunky’s nose.'],
  [55.4,'The image travels along a strip of film.'],
]

// The tiny contact spark is immediate. The much larger pool of light on
// the desk and Skunky's face blooms over several frames. Let the previous
// note decay while the next one starts, including the paired eighths.
export function bounce(t:number,arrivals:readonly number[],tau:number){
  let intensity=0
  for(const at of arrivals){
    const dt=t-at
    if(dt<=0)break
    intensity=Math.max(intensity,smooth(0,.082,dt)*Math.exp(-dt/tau))
  }
  return intensity
}

// Return no energy before an impact. In particular the windows must not
// light up while the leading edge of the mallet is still in the air.
export function decay(t:number,arrivals:readonly number[],tau:number){
  for(let j=arrivals.length-1;j>=0;j--){
    if(t>=arrivals[j])return Math.exp((arrivals[j]-t)/tau)
  }
  return 0
}
