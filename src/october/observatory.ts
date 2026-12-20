import {at} from '../september/stage.ts'
import {sky} from './shutters.ts'
import {aperture,crane} from './cupola.ts'
import {manuscripts} from './manuscripts.ts'
import {enter} from './studio.ts'
import {at as begins} from './timing.ts'
import type {Shot} from './art.ts'

export {span,bound} from './shutters.ts'
export {aperture}
export const axis=(w:number,h:number,t:number)=>at(aperture(w,h,t),500,340)

export const strip:Shot=(c,w,h,t,a)=>{
  const f=aperture(w,h,t)
  enter(c,f,a.vault)
  sky(c,t,begins.withdrawal)
  c.restore()
  if(t<22.29)manuscripts(c,crane(w,h,t),t)
}
