import {ease,mix} from '../../overture/paint.ts'
import {travel} from '../../september/camera.ts'
import {portrait} from '../../august/stage.ts'

export function composition(w:number,h:number){
  const tall=portrait(w,h)
  const unit=Math.min(w/(tall?454:814),h/(tall?789:486))
  return {x:w*(tall?.5:.691),y:h*(tall?.631:.482),unit}
}

// The room's camera, measured from where it comes to rest over the desk.
// Anything standing on the desk uses the same move as the painting.
export function dolly(t:number){
  const fall=ease(51.61,54.06,t),lean=ease(59.8,63.83,t)
  return {fall,lean,width:1-.09*lean-.047*ease(53,60,t),
    x:51*(1-fall)-36*lean,y:266*(1-fall)-83*lean}
}

// The teal book comes off the shelf spine first and turns to face us.
// Its spine becomes the gutter of the physics notebook.
export const pulled=60.27,lifted=60.72,seated=61.85
export function volume(t:number){
  const out=ease(pulled,lifted,t),handoff=ease(lifted-.1,seated,t)
  const lift=4*handoff*(1-handoff)
  const zoom=travel(t,[[lifted-.1,0],[61.15,.25],[61.62,.903],[seated,1]])
  return {x:mix(173-7*out,104,handoff),y:mix(-139+5*out,0,handoff)-23*lift,
    width:mix(20+3*out,208,zoom),roll:-.094*lift,yaw:-1.5*(1-ease(pulled+.13,61.34,t)),
    visible:ease(pulled-.05,pulled+.1,t)}
}
