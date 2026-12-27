import type {Step} from './station.ts'
import {hurry} from '../overture/rate.ts'

// What comes next is built while the film plays, in small steps, and picture and
// sound never wait for it. One step in every picture isn't enough: a third of
// them only wait for the next strip of a painting, and a phone that saves power
// shows half as many pictures. So small steps share a picture, for a few
// milliseconds. The less time is left, the more of them.

// This many seconds before the landing its work begins. They are seconds on the viewer's own clock:
// building takes as long at every speed, so a faster film begins further ahead.
export const begin=45
export const ahead=()=>begin*hurry()
const calm=3,hurried=12,soon=15
// Milliseconds of one picture, when somebody sees the next place in `left` seconds.
export const share=(left:number)=>hurried+(calm-hurried)*Math.min(1,Math.max(0,left/soon))
// Takes steps until this picture has had its share, or until one has to wait. `left` is in
// seconds of the film.
export function some(next:()=>Step|undefined,left:number,clock=()=>performance.now()){
  const until=clock()+share(left/hurry())
  while(next()==='work'&&clock()<until);
}
