import {smooth} from '../stage/math.ts'
import drive from './press-drive.json' with {type:'json'}

// Absolute film time, in seconds. April follows the 169-second March cut.
const start=169
export const panEnd=4
const glass=start+panEnd
const proof=glass+24
const flight=proof+10
const press=drive.sceneStart
const pressAction=press+drive.leadIn
const rally=pressAction+10
export const april={start,glass,test:glass+6,access:glass+16,proof,flight,press,pressAction,rally,
  card:rally+5.08,results:rally+5.24,end:rally+11} as const

// Let the last planes glide on after the comparison fades. Dip through
// the dark blue of the captions before the workroom comes up.
export const comparisonOpacity=(t:number)=>1-smooth(press-.54,press-.17,t)
export const roomFade=(t:number)=>t<press?smooth(press-.36,press,t):1-smooth(press,press+.38,t)

// As the wrist turns, carry the hand across from the arena to the desk.
export const dissolve=april.card-.36
