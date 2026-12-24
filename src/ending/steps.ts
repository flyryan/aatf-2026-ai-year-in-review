import type {Step} from './station.ts'

// What comes next is built while the film plays, in small steps, and picture and
// sound never wait for it. One step in every picture isn't enough: a third of
// them only wait for the next strip of a painting, and a phone that saves power
// shows half as many pictures. So small steps share a picture, for a few
// milliseconds. The less time is left, the more of them.

// This many seconds before the landing its work begins.
export const begin=45
const calm=3,hurried=12,soon=15
// Milliseconds of one picture, when the next place is seen in `left` seconds.
export const share=(left:number)=>hurried+(calm-hurried)*Math.min(1,Math.max(0,left/soon))
// Takes steps until this picture has had its share, or until one has to wait.
export function some(next:()=>Step|undefined,left:number,clock=()=>performance.now()){
  const until=clock()+share(left)
  while(next()==='work'&&clock()<until);
}
