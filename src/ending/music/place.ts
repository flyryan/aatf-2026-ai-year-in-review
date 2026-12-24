import {beat,first,second,summit,thin,third} from './notes.ts'
import type {Frame} from '../station.ts'
import {mix,upright} from '../swirl/moves.ts'

// July's train in metres. One unit of the film's drawing is `S` metres, the
// rail is at `rail`, and the front of the engine stands at `nose`.
export const S=.0125,rail=-.75,water=-3,far=-70
// The five lines of the staff, later the wires beside the track
export const staff={z:-11,low:2.95,gap:.5,left:-15,right:15} as const
export const track=staff.z
export const speed=541.2 // units a second, as in July
export const pitch=.114 // metres from one pixel to the next: 10,000 windows make 125 by 80
export {beat,summit}
export const bar=4*beat
export const cues={unfold:first-.8,first,second,drawn:second+.95,third,thin,end:28.8} as const
export interface Layout{cols:number,rows:number,middle:number,nose:number,up:number}
// Upright, the same 10,000 windows stand 80 wide and 125 high.
export function layout(f:Pick<Frame,'w'|'h'>):Layout{
  const p=upright(f)
  return p>.5?{cols:80,rows:125,middle:3.1,nose:3.2,up:1}:{cols:125,rows:80,middle:1.75,nose:4.4,up:0}
}
// Notes hang on the five wires at their pitch.
export const height=(midi:number)=>staff.low+(midi-60)*.1
// Where the engine is when a note sounds: its bell, above the boiler.
export const bell=-1.9
// ---- How the train runs. It always does the same speed. The camera travels
// beside it, but slower, so that the train gains on it in every second in which it
// is seen. In the painted version the camera falls back more and more and comes to
// a stand, and the train runs through the picture and out of it.
export const pace=speed*S // metres a second
export const travel=(t:number)=>speed*(t-cues.first)
// Metres a second that it gains in the game and in the drawing, and in the painting
// at first. `from` and `to`: when the camera falls back, until it stands.
const lets={wide:{early:.25,start:1,slow:1,from:20.4,to:25},tall:{early:.12,start:2.1,slow:.5,from:21.5,to:24.8}} as const
export function noseAt(l:Layout,t:number){
  const o=l.up?lets.tall:lets.wide
  if(t<cues.third)return l.nose+o.early*(Math.max(t,cues.unfold)-cues.third)
  const all=o.to-o.from,x=Math.max(0,Math.min(1,(t-o.from)/all))
  return o.start+o.slow*(t-cues.third)+(pace-o.slow)*(all*(x**3-x**4/2)+Math.max(0,t-o.to))
}
// How far the ground has gone by, in metres, for everything that stands on it
export const passed=(l:Layout,t:number)=>travel(t)*S-noseAt(l,t)
// The last of its coaches carries a red lamp.
export const coachesBehind=3
export const tail=(527.5+519*coachesBehind+18)*S
export const tailAt=(l:Layout,t:number)=>noseAt(l,t)-tail
// The far town goes by, in units of the painting. Lines and paint agree.
export const drift=4.2
// The sun sets, and at the very end the painting goes over into the next picture.
export const sets={from:22.6,to:27.2} as const
export const gone={from:27.3,to:28.7} as const
export {mix}
