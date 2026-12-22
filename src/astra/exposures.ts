import {smooth} from '../stage/math.ts'
import {hits} from './cues.ts'
import {rack,loopLength} from './roller.ts'

// The six positive prints on the outgoing filmstrip.
export const prints=[8.31,10.57,19.73,26.63,36.70,46.29]

// Still exposures from the actual take. The camera can cover hundreds
// of metres, so slowing the ride alone is insufficient for reduced motion.
const stills=[
  [0,0], [2.4,2.4], [5.6,5.807], [7.67,prints[0]], [9.7,prints[1]], [12.8,14.63],
  [15.84,17.4], [19.6,prints[2]], [23.93,prints[3]], [27.4,29.17], [30.42,30.81],
  [hits.plunge[0],32.426], [33.46,34.833], [hits.breach[0],prints[4]], [38.24,37.92],
  [41,42.06], [43.59,43.946], [45.62,prints[5]], [48.54,49.99], [50.72,52.124],
  [53.37,53.642], [54.5,54.86], [rack,56.01], [56.57,57.598]
]
// For devices without WebGL, reuse the six prints above. Skunky still
// comes from the desk cels. Only the other twelve shots need storage.
export const reserve=stills.map(s=>s[1]).filter(t=>
  ((t>7.6&&t<51.7)||t>=rack)&&!prints.includes(t))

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
