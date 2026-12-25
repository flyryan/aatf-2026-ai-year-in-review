import type {Shot} from '../art.ts'
import {ease,sheet,type C} from '../../overture/paint.ts'
import {still} from '../timing.ts'
import {alpha} from './stage.ts'
import {voice} from './voice.ts'
import {review} from './review.ts'
import {prototypes} from './prototypes.ts'
import {fermat} from './fermat.ts'
import {pledge} from './pledge.ts'
import {laboratory} from './laboratory.ts'
import {factory} from './conveyor.ts'
import {brief} from './brief.ts'
import {routes} from './routes.ts'
import {emptied} from '../../overture/kept.ts'

const arctic=['sky-fjord','sky-catcher']
const bench=['winter-bench','people-maker']
export const assets:Record<string,string[]>={
  september:['folio'],
  october:[...arctic,'people-maker','people-apollo'],
  'november/workshop':['winter-bench','relay-bench','diode-mat','paris-call','test-cell','auto-line','drafting-table','airspace']
}
// A seek into either side of a dissolve needs both sets. The closing
// fingers, tray and airliner instead meet on three single-frame cuts.
export const shots:Record<number,string[]>={
  0:[...arctic,...bench],7:[...bench,'relay-bench','diode-mat'],
  14:['relay-bench','diode-mat','folio'],19:['diode-mat','folio','paris-call'],
  30:['folio','paris-call','test-cell'],36:['paris-call','test-cell'],
  42:['people-apollo','auto-line'],47:['drafting-table'],54:['airspace']
}

const takes:Shot[]=[voice,review,prototypes,fermat,pledge,laboratory,factory,brief,routes]
const changes=[
  [7.45,7.59],[13.922,14.072],[18.912,19.126],[29.952,30.056],
  [35.91,36.083],[42,42],[47,47],[54,54]
]
const starts=Object.keys(shots).map(Number)
export function exposure(t:number){
  const i=changes.filter(([,to])=>t>=to).length
  const change=changes[i]
  const next=change&&t>change[0]?ease(change[0],change[1],t):0
  return {i,next}
}

// Dissolve finished frames. Applying opacity to the individual passes
// would let the room show through the faceplate and the hands.
let second:C|undefined
emptied(()=>{second=undefined})
export const drawWorkshop:Shot=(c,w,h,time,art,low)=>{
  const t=low?still(time):time
  const {i,next}=exposure(t)
  const end=i===0?7.59:starts[i+1]??60
  takes[i](c,w,h,Math.min(t,end),art,low)
  if(!next){second=undefined;return}
  if(second?.canvas.width!==w||second.canvas.height!==h)second=sheet(w,h)
  const layer=second
  layer.clearRect(0,0,w,h)
  takes[i+1](layer,w,h,Math.max(starts[i+1],t),art,low)
  alpha(c,next,()=>c.drawImage(layer.canvas,0,0,w,h))
}
