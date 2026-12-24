import {travel,type Knot} from '../../september/camera.ts'
import {ascent,project,surfaceTime} from '../../september/ascent.ts'

// Seconds of this station, on the grid of the music.
export const beats={
  prints:[-.7,3.65,4.15,4.5],shot:-.4,arrow:5,note:5.7,noted:8.8,bow:11.4,under:12.8,plan:13.2,
  whole:15.7,fly:17.4,clay:17.4,first:17.5,film:19.5,line:22.4,out:25.2,rest:28,loose:28.8,dark:31.6
} as const

// The camera of the film flies on the film's own clock, about as fast as in the
// film. Only where the lens goes through the surface does time nearly stand.
const before:Knot[]=[[16.5,24.85],[17.4,25.34],[18.2,25.98],[18.8,26.74],[19.3,27.5],[19.8,28.22],[20.4,28.98],[21.2,29.76],[21.95,30.36],[22.4,30.535]]
const after:Knot[]=[[25.3,30.87],[26,31.55],[27,32.6],[28,33.31]]
// The line runs down to his hair by 23.5, is slowest at his eyes and at his
// feet by 24.8, wherever this shape of the picture puts him.
const still=[...before,...after]
let known={shape:0,knots:still}
function knots(shape:number){
  if(known.shape!==shape){
    const p=ascent(720*shape,720,30.74),{x,y,z}=p.paw
    const at=(up:number,more:number)=>surfaceTime+(project(p,x,y*up,z).y/720+more-.5)/3.6
    known={shape,knots:[...before,[23.5,at(2.4,-.02)],[24.15,at(1.7,0)],[24.8,at(0,.02)],...after]}
  }
  return known.knots
}
export function filmTime(t:number,shape=16/9){
  if(t<=28)return travel(t,t<=22.4||t>=25.3?still:knots(shape))
  // He lifts his head after the lamps once they have left the water.
  return 33.31+.4*(t-28)+.9*Math.max(0,t-28.5)
}
// The waves on the lens keep moving while the camera hardly does.
export function flow(t:number){
  const at=(t:number)=>filmTime(t)-surfaceTime
  return t<22.4?at(t):at(22.4)+.42*(t-22.4)
}
