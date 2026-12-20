import type {Shot} from '../art.ts'
import {type C,ease,sheet} from '../../overture/paint.ts'
import {alpha} from '../../august/stage.ts'
import {gulf} from './weather.ts'
import {room,shelf} from './library.ts'
import {deepSky} from './observatory.ts'
import {notebook} from './notebook.ts'

// Render only one field at rest. During the shared moves, composite the
// whole incoming field once, not each transparent layer independently.
let spare:C|undefined
function through(outgoing:Shot,incoming:Shot,begin:number,end:number):Shot{
  return (c,w,h,t,a,low)=>{
    if(t>=end)return incoming(c,w,h,t,a,low)
    outgoing(c,w,h,t,a,low)
    if(t<=begin)return
    if(spare?.canvas.width!==w||spare.canvas.height!==h)spare=sheet(w,h)
    const frame=spare
    incoming(frame,w,h,t,a,low)
    alpha(c,ease(begin,end,t),()=>c.drawImage(frame.canvas,0,0))
  }
}
const rooms=through(through(gulf,deepSky,41.04,42.61),room,47.97,49.12)
export const voyage:Shot=(c,w,h,t,a,low)=>{
  rooms(c,w,h,t,a,low)
  if(t>=47.13&&t<56.36)shelf(c,w,h,t,a,low)
  if(t>=55.85)notebook(c,w,h,t,a,low)
}
