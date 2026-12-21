import {alpha,at,edge,star} from '../september/stage.ts'
import {type C,pulse,ease,spot,tint,windowed} from '../overture/paint.ts'
import {bound,glass,lights,sky} from './shutters.ts'
import {aperture} from './cupola.ts'
import {enter} from './studio.ts'
import {moon} from './moon.ts'
import {count} from './measure.ts'
import {travel} from '../september/camera.ts'
import type {Shot} from './art.ts'

export {span,bound} from './shutters.ts'
export {aperture}
export const axis=(w:number,h:number,t:number)=>at(aperture(w,h,t),500,340)

// The observatory also appears in November. Keep that mechanism on
// its own clock so October can take time to explain what it measures.
export const closing=92.73,remaining=93.92
export const shutterTime=(t:number)=>travel(t,[
  [81,21.341],[82,21.936],[84,22.99],[88.56,23.81],[closing,26.49],[96.4,29.18],[98,30],[99,30.6]
])

// Show how far the new bounds still are from Riemann’s line. The two
// rulers grow from the same light, stop at the mint edges, then reflect
// back. The glass stays put and every plotted point stays on the axis.
export const reach=(t:number)=>bound(shutterTime(t))*ease(remaining-.09,remaining+1.04,t)
function distance(c:C,t:number){
  const show=windowed(t,remaining-.09,remaining+.16,96.48,97.31)
  if(!show)return
  const end=bound(shutterTime(t)),r=reach(t)
  c.save()
  c.translate(glass.x,glass.y)
  c.globalCompositeOperation='screen'
  const y=lights[15].y-glass.y
  const hit=pulse(t,remaining+1.04,.23)
  const hot=end*(1-ease(remaining+1.04,96.39,t))
  for(const side of [-1,1]){
    c.save()
    c.scale(side,1)
    c.translate(0,y)
    alpha(c,show,()=>{
      const g=tint(c,0,0,end,0,'#fff3ae','#ffdf95b3','#fefdd7')
      edge(c,[0,0],[r,0],1.74,g)
      for(let i=1;i<=12;i++){
        const x=i*end/12
        const high=i%3===0
        const h=high?10:4
        const v=ease(x-6,x,r)
        edge(c,[x,-h*v],[x,h*v],high?1.83:1.06,high?'#ffe6b6':'#fbc788b3')
      }
      spot(c,r,0,22+48*hit,76+130*hit,'#ffdf92aa','#ffd37200')
      edge(c,[r,-10],[r,10],2.4,'#fff7c4')
      alpha(c,ease(remaining+.7,remaining+1.04,t),()=>{
        const q=pulse(t,95.57,.52)
        spot(c,hot,0,24,87+111*q,'#ffdb85a3','#b9771200')
      })
    })
    c.restore()
  }
  alpha(c,show,()=>{
    const light=pulse(t,96.39,.37)+pulse(t,remaining,.3)
    spot(c,0,y,54+74*light,216+44*light,'#fff79290','#d7941800')
    star(c,0,y,12+24*light)
  })
  c.restore()
}
export const strip:Shot=(c,w,h,t,a)=>{
  const f=aperture(w,h,t)
  enter(c,f,a.vault)
  moon(c,a,t)
  sky(c,shutterTime(t),30)
  count(c,t)
  distance(c,t)
  c.restore()
}
