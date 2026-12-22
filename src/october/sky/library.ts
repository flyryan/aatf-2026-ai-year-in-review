import type {Shot} from '../art.ts'
import {type C,ease,pulse,spot} from '../../overture/paint.ts'
import {alpha,shot} from '../../august/stage.ts'
import {flecks,set,source} from '../../september/stage.ts'
import {composition,dolly} from './catalog.ts'

export const room:Shot=(c,w,h,t,a)=>{
  const {x,y,unit}=composition(w,h),move=dolly(t)
  const f=shot(w,h,663-move.x,290-move.y,w/unit*move.width,x/w,y/h)
  set(c,f,a['sky-study'],'#231522')
  flecks(c,t,548,291,646,469,84,.73)
  const glow=.61+.17*Math.sin(.87*t)+.19*pulse(t,61.85,.66)
  c.globalCompositeOperation='screen'
  spot(c,431,304,136,138,'#ffbd60d5','#ff85382b','#ff9d2300')
  alpha(c,glow,()=>spot(c,467,450,187,66,'#ffb84d9d','#ffba5a00'))
  c.restore()
}

// All six covers are on one transparent contact sheet. Keep the narrow
// spaces between them out of the sampled area to avoid adjacent bindings.
export const maple=1
export function cover(c:C,cel:HTMLImageElement,i:number){
  const im=source(cel),k=im.width/820
  const left=36+257*(i%3),top=49+377*Math.floor((i%6)/3)
  c.drawImage(im,left*k,top*k,235*k,346*k,0,-148,200,296)
}
