import {at} from '../september/stage.ts'
import {sky} from './shutters.ts'
import {aperture} from './cupola.ts'
import {enter} from './studio.ts'
import {moon} from './moon.ts'
import {travel} from '../september/camera.ts'
import type {Shot} from './art.ts'

export {span,bound} from './shutters.ts'
export {aperture}
export const axis=(w:number,h:number,t:number)=>at(aperture(w,h,t),500,340)

// The observatory also appears in November. Keep that mechanism on
// its own clock so October can take time to explain what it measures.
export const shutterTime=(t:number)=>travel(t,[
  [81,21.341],[82,21.936],[84,22.99],[90,26.49],[96.4,29.18],[98,30],[99,30.6]
])
export const strip:Shot=(c,w,h,t,a)=>{
  const f=aperture(w,h,t)
  enter(c,f,a.vault)
  moon(c,a,t)
  sky(c,shutterTime(t),30)
  c.restore()
}
