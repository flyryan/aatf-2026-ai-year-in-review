import {type C,ease} from '../overture/paint.ts'
import {game} from '../windmill/draw.ts'
import {shot,dolly} from './camera.ts'

// The opening photo becomes the mill at the far side of the box. Move
// down to the cup and then pull back to show the distance still to go.
export function harborCamera(w:number,h:number,t:number){
  const a=w/h,phone=a<1.12
  const width=phone?Math.max(653,a*955):Math.max(1055,a*562)
  const wide=shot(w,h,666,268,width,phone?.5:.686,phone?.594+.04*ease(.52,.83,a):.504)
  const focus=shot(w,h,529,291,phone?Math.max(385,a*549):Math.max(611,a*332),
    phone?.5:.662,phone?.621:.528)
  const look=ease(.61,3.62,t)-ease(4.72,10.48,t)
  return dolly(wide,focus,528,302,look)
}

export function drawHarbor(c:C,w:number,h:number,t:number,low:boolean,plaster:HTMLImageElement,board:HTMLImageElement){
  game(c,harborCamera(w,h,low?11:t),{board,plaster},'march',t,low)
}
