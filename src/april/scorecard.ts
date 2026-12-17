import {type C,ease,spot} from '../overture/paint.ts'
import {lens,plate,shot} from '../march/camera.ts'
import {paw} from './catch.ts'
import {clock,journal} from './journal.ts'
import {scorecard} from './cards.ts'

export function drawScore(c:C,w:number,h:number,age:number,low:boolean,wood:HTMLImageElement,stock:HTMLImageElement,caught:HTMLImageElement){
  const a=w/h,small=a<1.12
  const t=low?(age<6.24?5.19:8.61):age
  const dolly=low?0:ease(5.5,10.64,t)
  const width=(small?Math.max(582,a*786):Math.max(898,536*a))/(1+.033*dolly)
  const cam=shot(w,h,678+13*dolly,255,width,small?.5:.681,small?.605:.462)
  c.save();lens(c,cam)
  plate(c,wood,cam,36,525)
  clock(c,t)
  journal(c,t,stock)
  scorecard(c,stock,t)
  c.save();c.globalCompositeOperation='screen'
  spot(c,892,29,377,331,'#ffc17324','#ffd66600')
  c.restore();c.restore()
  if(!low)paw(c,caught,w,h,t,'back')
}
