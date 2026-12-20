import {windowed,TAU} from '../overture/paint.ts'
import {alpha,at} from '../september/stage.ts'
import {sky,glass} from './shutters.ts'
import {aperture,crane} from './cupola.ts'
import {manuscripts} from './manuscripts.ts'
import {enter} from './studio.ts'
import {Footage} from '../overture/footage.ts'
import take from '../../art/october/numberphile.json' with {type:'json'}
import {at as begins,start} from './timing.ts'
import type {Shot} from './art.ts'

export {span,bound} from './shutters.ts'
export {aperture}
export const axis=(w:number,h:number,t:number)=>at(aperture(w,h,t),500,340)

export const strip:Shot=(c,w,h,t,a)=>{
  const f=aperture(w,h,t)
  enter(c,f,a.vault)
  sky(c,t,begins.tao)
  c.restore()
  if(t<22.29)manuscripts(c,crane(w,h,t),t)
}

// Hold on the observatory. The same brass rim frames the interview and
// the entire documentary shot runs at its original cadence and aspect.
export const excerpt={
  clip:new Footage(take.movie,take.fps,take.frames),
  at:start+begins.tao+take.lead
}
export const tao:Shot=(c,w,h,t,a,low)=>{
  const f=aperture(w,h,t)
  enter(c,f,a.vault)
  const show=low?1:windowed(t,begins.tao,begins.tao+take.lead,begins.withdrawal-.8,begins.withdrawal-.27)
  if(t<begins.tao)sky(c,t,begins.tao)
  alpha(c,show,()=>{
    c.save()
    c.beginPath();c.ellipse(glass.x,glass.y,glass.rx,glass.ry,0,0,TAU);c.clip()
    c.drawImage(excerpt.clip.frame(a.numberphile,low),154,25,692,692)
    const edge=c.createRadialGradient(500,371,295,500,371,346)
    edge.addColorStop(0,'#0c0a1600')
    edge.addColorStop(.76,'#130c2020')
    edge.addColorStop(1,'#100b1880')
    c.fillStyle=edge;c.fillRect(154,25,692,692)
    c.restore()
  })
  c.restore()
}
