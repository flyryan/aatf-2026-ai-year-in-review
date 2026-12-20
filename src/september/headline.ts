import {ease,mix} from '../overture/paint.ts'
import sheet from '../../art/september/cues.json' with {type:'json'}

export const beat=60/sheet.bpm

// Leave one beat of just the picture between headlines. Across a chapter
// boundary the outgoing line finishes on the new clock, after the cut.
export function headlines(t:number,from:number,next:number|undefined,period:number,carry=0){
  const enter=from+(carry?carry+period:from===0?.02:period/2)
  const exit=next===undefined?Infinity:next-period/2
  const incoming=ease(enter,enter+.33,t)*(next===undefined?1:1-ease(exit-.36,exit,t))
  const outgoing=carry?1-ease(0,carry,t):0
  return {incoming,outgoing}
}

// The top shade follows the lower edge of the text on a phone. The same
// interpolation runs on either side of the cut, without storing old frames.
export function shadeDepth(h:number,t:number,from:number,next:number,bottom:number,
                           neighbor:(direction:-1|1)=>number,low:boolean){
  const depth=(b:number)=>Math.max(.347*h,Math.min(h*.51,b+h*.109))
  const stop=depth(bottom)
  if(low)return stop
  if(t<from+.7){
    // The previous chapter held its last frame right up to the boundary.
    return mix(depth(neighbor(-1)),stop,ease(from===0?0:-.7,.7,t-from))
  }
  if(t>next-.7)return mix(stop,depth(neighbor(1)),ease(-.7,.7,t-next))
  return stop
}
