import {travel,type Knot} from '../../september/camera.ts'
import {ascent,project,surfaceTime} from '../../september/ascent.ts'

// Seconds of this station, on the grid of the music.
export const beats={
  // The whirlpool comes over from `swirl` and is calm water again by `calm`.
  shot:-1.4,prints:[.45,.95,1.3],arrow:1.8,calm:2.4,note:2.5,noted:5.6,bow:8.2,under:9.6,plan:10,
  whole:12.5,fly:14.2,clay:14.2,first:14.3,film:16.4,line:19.2,eyes:20.9,out:22,rest:24.8,
  // The light in his room goes, and nothing moves on the black water from `still` on.
  night:25,dark:26.2,still:27.2
} as const

// The camera of the film flies on the film's own clock, about as fast as in the
// film. Only where the lens goes through the surface does time nearly stand.
const before:Knot[]=[[13.3,24.85],[14.2,25.34],[15,25.98],[15.6,26.74],[16.1,27.5],[16.6,28.22],[17.2,28.98],[18,29.76],[18.75,30.36],[19.2,30.535]]
const after:Knot[]=[[22.1,30.87],[22.8,31.55],[23.8,32.6],[24.8,33.31]]
// The line runs down to his hair by 20.3, is slowest at his eyes and at his
// feet by 21.6, wherever this shape of the picture puts him.
const still=[...before,...after]
let known={shape:0,knots:still}
function knots(shape:number){
  if(known.shape!==shape){
    const p=ascent(720*shape,720,30.74),{x,y,z}=p.paw
    const at=(up:number,more:number)=>surfaceTime+(project(p,x,y*up,z).y/720+more-.5)/3.6
    known={shape,knots:[...before,[20.3,at(2.4,-.02)],[20.95,at(1.7,0)],[21.6,at(0,.02)],...after]}
  }
  return known.knots
}
export function filmTime(t:number,shape=16/9){
  if(t<=beats.rest)return travel(t,t<=19.2||t>=22.1?still:knots(shape))
  return 33.31+.4*(t-beats.rest)
}
// The waves on the lens keep moving while the camera hardly does.
export function flow(t:number){
  const at=(t:number)=>filmTime(t)-surfaceTime
  return t<beats.line?at(t):at(beats.line)+.42*(t-beats.line)
}
