import {type C,type Point,ease,pulse} from '../overture/paint.ts'
import {drawGlider,origin} from '../january/glider.ts'
import {londonView} from './flyover.ts'
import {filament} from '../july/frame.ts'
import {type Art,type Shot} from './art.ts'
import {whale} from './whale.ts'
import {air,approach,skyPlate,type Approach} from './interchange.ts'
import {viaduct} from './viaduct.ts'
import {mail} from './airmail.ts'

import {star,at,alpha,plate,lens,type Frame} from './stage.ts'

function exchange(c:C,t:number,im:HTMLImageElement,view:Approach,frame:Frame){
  viaduct(c,view,t,im,frame)
  for(const {i,dt,pose,route,lead} of mail(t)){
    c.save()
    if(!lead){
      c.translate(...view.origin)
      c.scale(view.scale(0),view.scale(0));c.translate(-500,-245)
    }
    const coord=(u:number):Point=>{const {x,y}=origin(route.pose(u)??pose);return [x,y]}
    alpha(c,.69*pose.alpha,()=>filament(c,coord,Math.max(0,dt-.12),dt,i%2?'#e8ffc4':'#ffc754',lead?1.31:1.02,18))
    drawGlider(c,pose)
    c.restore()
    star(c,...view.origin,pulse(dt,.966,.034)*6.5*view.scale(0))
  }
}
export const station=(w:number,h:number,t:number)=>at(air(w,h,t),...approach(t).origin)
function flight(c:C,w:number,h:number,t:number,a:Art){
  const f=air(w,h,t),climb=ease(8.21,10.95,t),view=approach(t)
  c.save();lens(c,f)
  if(climb>0){
    c.save()
    c.globalAlpha*=climb
    const sky=skyPlate(f,t,view)
    c.translate(sky.x,sky.y);c.scale(sky.scale,sky.scale);c.translate(-500,-310)
    plate(c,sky.plate,a.updraft,'#11263d')
    c.restore()
  }
  if(t>=6&&t<15.6)whale(c,t,a.whale,f)
  if(t>11.8)alpha(c,ease(11.8,12.1,t),()=>exchange(c,t,a.sorting,view,f))
  c.restore()
}

export const fly:Shot=(c,w,h,t,a,low)=>{
  if(t<10.95)londonView(c,w,h,t,a,low)
  if(t>=6)flight(c,w,h,t,a)
}
