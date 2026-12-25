import {ascent as film,settled} from '../../september/ascent.ts'
import {rig} from '../../september/pose.ts'
import {smooth} from '../../stage/math.ts'

// Where the film's lens stands above the water. In a narrow picture the film lets his tail
// run out of it. Here he is looked at for longer, so the picture moves aside for him while
// the lens sweeps around the rail, just as far as it takes. The way of the lens stays the film's.
export const tail=575,edge=.962
let known={shape:0,aside:0}
export function aside(w:number,h:number){
  if(known.shape!==w/h){
    const {origin,size}=rig(film(w,h,settled))
    known={shape:w/h,aside:Math.max(0,(origin.x+tail*size)/w-edge)}
  }
  return known.aside
}
export function ascent(w:number,h:number,t:number){
  const p=film(w,h,t)
  p.u-=w*aside(w,h)*smooth(31.35,33.15,t)
  return p
}
