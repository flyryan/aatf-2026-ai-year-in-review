import {beat,first,second,summit,thin,third} from './notes.ts'
import type {Frame} from '../station.ts'
import {onward,staff} from '../swirl/place.ts'
import {mix,upright} from '../swirl/moves.ts'
export {onward,staff}

// July's train in metres. One unit of the film's drawing is `S` metres, the
// rail is at `rail`, and the front of the engine stands at `nose`.
export const S=.0125,rail=-.75,water=-3,far=-70,track=staff.z
export const speed=541.2 // units a second, as in July
export const pitch=.114 // metres from one pixel to the next: 10,000 windows make 125 by 80
export {beat,summit}
export const bar=4*beat
export const cues={unfold:first-.8,first,second,drawn:second+.95,third,thin,end:28.8} as const
export interface Layout{cols:number,rows:number,middle:number,nose:number,up:number}
// Upright, the same 10,000 windows stand 80 wide and 125 high.
export function layout(f:Pick<Frame,'w'|'h'>):Layout{
  const p=upright(f)
  return p>.5?{cols:80,rows:125,middle:3.1,nose:3.1,up:1}:{cols:125,rows:80,middle:1.75,nose:4.7,up:0}
}
// Notes hang on the five wires at their pitch.
export const height=(midi:number)=>staff.low+(midi-60)*.1
export const noseAt=(l:Layout,_t:number)=>l.nose
// Where the engine is when a note sounds: its bell, above the boiler.
export const bell=-1.9
export const travel=(t:number)=>speed*(t-cues.first)
// At the end the train runs away to the right, and its last lamp is red.
export const leaves={from:cues.thin-.55,lamp:27.85,coaches:5,at:9} as const
const tail=(527.5+519*leaves.coaches+18)*S
export const haste=(tail+leaves.at-4.7)/(leaves.lamp-leaves.from)**2.4
export const run=(t:number)=>haste*Math.max(0,t-leaves.from)**2.4
// The hall comes back with a floor of lacquer. By then the train runs on it.
export const onto={from:thin-.25,to:thin+.75,by:-rail+.02} as const
export const tailAt=(l:Layout,t:number)=>l.nose+run(t)-tail
// The far town goes by, in units of the painting. Lines and paint agree.
export const drift=4.2
export {mix}
