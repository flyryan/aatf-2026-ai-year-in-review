import {score,cylinder} from '../february/boxMechanism.ts'

// Three turns through the same four-second phrase, played 25% faster.
// Leave out the pickup to the original second phrase so every instrument
// gets a clean attack on D. The same bass underlies all three takes.
export const takes=3,turnLength=3.2
export const phrase=score.filter(([t])=>t<3.875)
export const music=Array.from({length:takes},(_,i)=>phrase.map(([t,n,h])=>[t+4*i,n,h])).flat()
export const brassRoll=cylinder(music)
export const song=music.map(([t,n,h])=>[t*.8,n,h*.8])
