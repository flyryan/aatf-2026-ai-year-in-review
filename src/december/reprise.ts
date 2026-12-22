import {score,cylinder} from '../february/boxMechanism.ts'

// Two turns through the same four-second phrase, played 25% faster.
// Leave out the pickup to the original second phrase so both instruments
// get a clean attack on D. The same bass underlies both takes.
export const phrase=score.filter(([t])=>t<3.875)
export const music=[...phrase,...phrase.map(([t,n,h])=>[t+4,n,h])]
export const brassRoll=cylinder(music)
export const song=music.map(([t,n,h])=>[t*.8,n,h*.8])
