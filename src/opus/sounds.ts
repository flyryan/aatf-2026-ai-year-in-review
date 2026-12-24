import type {Sound} from '../astra/sounds.ts'
import {at,duration} from './cues.ts'

// Closed captions follow what the ear hears, on the film's local clock.
const notes:[from:number,until:number,description:string][]=[
  [-4,-.05,'[Paper wings glide in]'],
  [0,3.3,'[A soft landing]'],
  [4,7.8,'[Paper unfolds]'],
  [8,13.8,'[A music box picks out a tune]'],
  [14,16.6,'[A small thud]'],
  [17,20,'[A lamp clicks on]'],
  [26,29.95,'[Rain patters on paper]'],
  [30,31.7,'[Silence]'],
  [34,39.6,'[The tune sets off at a walk]'],
  [40,44.6,'[Planks clack, a bell rings]'],
  [48,54.6,'[Paper creaks as the music climbs]'],
  [56,62,'[Harp and strings, almost still]'],
  [66,73,'[Tiny glints over quiet strings]'],
  [76,82,'[A cello takes the tune]'],
  [86,94.6,'[Pencils write, one after another]'],
  [96,101.3,'[Running feet splash uphill]'],
  [101.5,103.9,'[A door shuts]'],
  [104,111.5,'[Rain, made of pencils writing]'],
  [112,115.8,'[Only the pencils left]'],
  [116,119.8,'[The strings return]'],
  [120,123.9,'[Doors open one by one]'],
  [124,129.4,'[The music box, on its own again]'],
  [129.5,133.9,'[The last note never comes]'],
  [134,135.9,'[Typing]'],
  [136.1,140,'[Whistle, wheels, paper]']
]
export function sounds():Sound[]{
  return notes.map(([from,until,line])=>[at(from),Math.min(at(until),duration-.05),line])
}
