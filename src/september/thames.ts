import {travel} from './camera.ts'

// The bridge and the surface of the Thames share a pinhole camera. River
// points have inverse depth proportional to their distance below the
// horizon. The masonry is vertical at the depth of the pier's waterline.
export const horizon=385,pier=440,quay=405,axis=647
export const riverDepth=(y:number)=>(y-horizon)/(pier-horizon)
export const riverScale=(y:number,run:number)=>1/(1-run*riverDepth(y))
export const riverRow=(y:number,run:number)=>horizon+(y-horizon)*riverScale(y,-run)
export const riverRun=(t:number)=>travel(t,[
  [2.62,-.172],[3.67,-.026],[4.5,.176],[5.18,.55],[5.87,.903],
  [6.65,1.036],[8.49,1.142],[11.04,1.248]
])
