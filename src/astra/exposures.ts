import {smooth} from '../stage/math.ts'
import {hits} from './cues.ts'
import {rack,loopLength} from './roller.ts'

// The six positive prints on the outgoing filmstrip.
export const prints=[8.31,10.87,20.19,26.63,36.70,46.29]

// Still exposures from the actual take. The camera can cover hundreds
// of metres, so slowing the ride alone is insufficient for reduced motion.
const stills=[
  [0,0], [2.4,2.4], [5.6,5.807], [7.67,8.25], [9.7,10.87], [12.8,14.052],
  [15.84,17.4], [19.6,20.19], [23.93,25.72], [27.4,28.07], [30.42,30.81],
  [hits.plunge[0],32.426], [33.46,34.833], [hits.breach[0],36.41], [38.24,39.47],
  [41,42.06], [43.59,43.946], [45.62,46.33], [48.54,49.99], [50.72,52.124],
  [53.37,53.642], [54.5,54.86], [rack,56.01], [56.57,57.598]
]
export function exposures(t:number,loop=false){
  if(loop&&t>=loopLength-.8){
    const blend=smooth(loopLength-.8,loopLength-.16,t)
    return {a:blend===1?loopLength:stills[stills.length-1][1],b:loopLength,blend}
  }
  let j=stills.length-1
  while(j>0&&stills[j][0]>t)j--
  const [cut,next]=stills[j],prev=stills[Math.max(0,j-1)][1]
  const blend=j?smooth(cut,cut+.64,t):1
  return {a:blend===1?next:prev,b:next,blend}
}
