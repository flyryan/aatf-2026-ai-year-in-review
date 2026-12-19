import {type C,ease} from '../overture/paint.ts'
import {dolly} from '../march/camera.ts'
import {at,portrait,shot,sky,view} from '../august/stage.ts'
import type {Art} from '../windmill/board.ts'
import {game} from '../windmill/draw.ts'
import {position} from '../windmill/film.ts'
import {marbleLens} from '../windmill/geometry.ts'

function tray(w:number,h:number,t:number){
  const tall=portrait(w,h)
  // Match August's last close-up. Follow the diagonal down to the second
  // bell, then hold both it and the striped gate in the same shot.
  const first=view(w,h,622,204,638,381,.677,.496,.61)
  const bell=tall?shot(w,h,708,291,Math.max(363,380*w/h),.5,.59):
    shot(w,h,719,291,Math.max(574,321*w/h),.689,.455)
  // Pull back with the returning marble. Leave both bells, the open
  // crossing and all four stationary vanes in sight for the last beat.
  const end=view(w,h,700,227,872,509,.689,.493,.629)
  const pan=t<25?dolly(first,bell,706,355,ease(20.62,25,t)):
    dolly(bell,end,790,221,ease(25.61,29.58,t))
  const detail=tall?shot(w,h,750,292,Math.max(306,403*w/h),.5,.61):
    shot(w,h,751,293,Math.max(448,253*w/h),.676,.464)
  const focus=ease(24.28,25.23,t)*(1-ease(25.41,26.25,t))
  return dolly(pan,detail,773,354,focus)
}

export function bridgePoint(w:number,h:number,t:number):[number,number]{
  const {x,y}=marbleLens(position('september',t))
  return at(tray(w,h,t),x,y)
}

export function bridge(c:C,w:number,h:number,t:number,a:Art,low:boolean){
  game(c,tray(w,h,low?30:t),a,'september',t,low)
  const tall=portrait(w,h)
  c.save()
  const shade=c.createLinearGradient(0,0,tall?0:w,tall?h:0)
  shade.addColorStop(0,sky)
  shade.addColorStop(tall?.25:.24,sky+'ed')
  shade.addColorStop(tall?.36:.385,sky+'c4')
  shade.addColorStop(tall?.42:.441,sky+'55')
  shade.addColorStop(tall?.485:.493,sky+'00')
  c.fillStyle=shade
  c.fillRect(0,0,w,h)
  c.restore()
}
