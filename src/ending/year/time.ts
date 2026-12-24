import {sat,smooth} from '../../stage/math.ts'
import {december} from './numbers.ts'
// Everything that happens in `year` and `names`, in seconds of `year`.
export const lasts=28.8
export const cue={
  // The line runs in from the hall. As it passes, the six covers at the entrance
  // light up, one on every beat. Then it takes the twelve streets in one run.
  enter:-1.2,beat:.4,near:0,light:3.2,lightStep:.2,
  sentence:4.5,address:6.3,clear:11.8,
  // Meanwhile four lights run along the line, and the covers trade places.
  run:5.5,runs:5.3,
  // The first covers open, then all of them, street by street.
  first:12.2,firstEnd:14.8,open:16,openStep:.36,
  factA:12.15,factAEnd:16.35,factB:16.7,factBEnd:20.8,
  // The line comes home, a held breath, then the windows leave the houses.
  pull:20.8,pulled:22.6,lift:22.8,full:24,release:27.4,
  // The river takes over. Its first picture passes the visitor at `river`.
  river:31.2,flows:41.5,
  // December's covers come together again and go out at the address.
  last:61.2,lastStep:2.6/(december-1),lastWay:2.4,
  // The red line runs on to the page in `dawn`, and takes its tail along.
  home:66,homeEnd:67.8
} as const
export {sat,smooth}
