import type {Foreground,Shot} from '../art.ts'
import {type C,type Point,ease,sheet} from '../../overture/paint.ts'
import {reveal} from '../../july/frame.ts'
import {alpha,at} from '../../august/stage.ts'
import {gulf,gulfFrame,isaias} from './weather.ts'
import {room} from './library.ts'
import {monitor} from './monitor.ts'
import {deepSky} from './observatory.ts'
import {notebook} from './notebook.ts'
import {emptied} from '../../overture/kept.ts'

// Render only one field at rest. During the shared moves, composite the
// whole incoming field once, not each transparent layer independently.
let spare:C|undefined
emptied(()=>{spare=undefined},'october')
export function blendSky(c:C,w:number,h:number,opacity:number,draw:(frame:C)=>void,eye?:Point){
  if(opacity<=0)return
  if(opacity>=1)return draw(c)
  if(spare?.canvas.width!==w||spare.canvas.height!==h)spare=sheet(w,h)
  const frame=spare
  draw(frame)
  if(eye)reveal(c,frame,...eye,opacity,.156)
  else alpha(c,opacity,()=>c.drawImage(frame.canvas,0,0))
}

function through(outgoing:Shot,incoming:Shot,begin:number,end:number,iris=false):Shot{
  return (c,w,h,t,a,low)=>{
    if(t>=end)return incoming(c,w,h,t,a,low)
    outgoing(c,w,h,t,a,low)
    if(t<=begin)return
    // The storm's dark eye opens straight onto the unobserved sky.
    const eye=iris?at(gulfFrame(w,h,t).frame,...isaias(1)):undefined
    blendSky(c,w,h,ease(begin,end,t),frame=>incoming(frame,w,h,t,a,low),eye)
  }
}
const rooms=through(through(gulf,deepSky,43.14,44.32,true),room,51.97,53.12)
export const voyage:Foreground=(c,w,h,t,a,low,behind)=>{
  rooms(c,w,h,t,a,low)
  behind?.()
  if(t>=51.61&&t<62.56)monitor(c,w,h,t,a,low)
  if(t>=61.85)notebook(c,w,h,t,a,low)
}
