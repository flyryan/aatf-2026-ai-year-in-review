import {sat,smooth} from '../../stage/math.ts'
import {lasts as stations} from '../timing.ts'
import {december} from './numbers.ts'
// Everything that happens in `year` and `names`, in seconds of `year`.
export const lasts=stations.year
// Where `names` ends. The last pictures are counted back from here, and all the
// time between belongs to the roll of credits.
export const end=lasts+stations.names
export const cue={
  // The line runs in from the hall. As it passes, the six covers at the entrance
  // light up, one on every beat. Then it takes the twelve streets in one run.
  enter:-1.2,beat:.4,near:0,light:3.2,lightStep:.2,
  sentence:4.4,address:6,clear:11.2,
  // Meanwhile four lights run along the line, and the covers trade places.
  run:5.5,runs:5.1,
  // The line comes home from the streets. Then it passes the eight days, one
  // every three beats, and what the film was longer by that day finds its place.
  streets:11.2,streetsEnd:12,days:[12.8,14,15.2,16.4,17.6,18.8,20,21.2],day:1.2,
  // The first picture of a day lands so long after the line has reached it, the
  // last one `landing` later. Each is `flies` on its way.
  lands:.22,landing:.80,flies:1.05,
  // The first full cut stands. Then the red line goes once round it, and on the surprise in the
  // harmony the work goes on: until `grown` the last tower is as high as the film is long today.
  made:22.4,circle:23.3,circled:25,again:25.6,grown:27.2,madeEnd:28,
  // The line comes home, a held breath, then the windows leave.
  pull:28,pulled:29,lift:29.2,full:30.4,release:33.8,
  // The river takes over. Its first picture passes the visitor at `river`.
  river:37.6,flows:end-32.1,
  // December's covers come together again and go out at the address.
  last:end-6,lastStep:2.6/(december-1),lastWay:2.4,
  // The red line runs on to the page in `dawn`, and takes its tail along: at `homeEnd`
  // that has passed the place where the river's line ends.
  homeEnd:end+.5
} as const
// How many metres of the river's line are still to go for its tail. From far in front it
// comes quickly, and seen from here always at much the same pace.
export const homeward=(t:number)=>{const left=Math.max(0,cue.homeEnd-t);return left*(3.8+10*left)}
// How much of the city is there, 0 to 1. Its sky, its houses and their windows come out of the
// dark of the hall together, while the hall's floor still covers nearly all of their image. All
// three have to be done in the same picture (`arrival` takes .999 for all of it).
export const comes=(t:number)=>{const k=smooth(-1.6,-.5,t);return k<.999?k:1}
export {sat,smooth}
