import {ease,mix} from '../overture/paint.ts'

export function boxFrame(w:number,h:number,t:number,reduced:boolean,carry=false){
  const a=w/h,phone=a<1.12
  // The camera stays on the box across both dates. Keep the hinge on the
  // same piece of wood throughout the fold, close-up and final pullback.
  const time=reduced?(t<8?3.22:t<13.5?13.21:17.87):t
  const age=Math.max(0,time-8)
  const push=ease(.07,4.03,time)-.35*ease(5.92,8,time)
  const travel=ease(.75,4.25,age)-(carry?0:.96)*ease(6.92,9.88,age)
  const roomW=(phone?Math.max(592,a*849):Math.max(1000,a*535))/(1+.035*push)
  // On taller phones frame the lid alone. A square frame has room for
  // both the lid and Skunky's face without cutting through his eyes.
  const both=phone&&a>=.68
  const closeW=phone?(both?550:311):Math.max(566,a*249)
  const vw=1/mix(1/roomW,1/closeW,travel)
  const vh=vw/a
  const roomH=roomW/a
  const x0=phone?Math.min(1000-roomW,686-roomW*.5):Math.min(1000-roomW,.41*(1000-roomW))
  const y0=phone?300-roomH*(.625-.035*ease(849,1210,roomH)):(roomH>562.5?.69:.94)*(562.5-roomH)
  const endX=both?430:745-closeW
  const left=591-vw*mix((591-x0)/roomW,(591-endX)/closeW,travel)
  const targetY=phone?(both?.632:.608+.083*ease(.465,.659,a)):.487
  const top=197-vh*mix((197-y0)/roomH,targetY,travel)
  return {time,age,vw,vh,left,top}
}
