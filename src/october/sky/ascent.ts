import {ease,mix} from '../../overture/paint.ts'
import {portrait} from '../../september/stage.ts'
import {travel} from '../../september/camera.ts'

// Start on September's last drawing of the hospital. Light from the
// launch reaches the glass, Skunky looks up, and the camera tilts past
// the roof to find the rocket already high in the sky.
export function liftoff(w:number,h:number,t:number){
  const phone=portrait(w,h),up=ease(.3,1.62,t)
  const cy=phone?mix(.562,.598,ease(.48,.99,w/h)):.371
  const ward=h*(1.058-cy)/285*1.068
  const homeX=w*(phone?.43:.641)+ward*42
  const homeY=h*cy+ward*47
  const k=ward*travel(t,[[0,1],[.46,1.09],[1.32,1.72],[1.94,phone?3.34:2.45]])
  const x=mix(homeX,w*(phone?.5:.701),ease(.14,1.56,t))
  const y=mix(homeY,h*(phone?.63:.568),ease(.14,1.56,t))
  // The rocket hangs above the roof by more than its own flame, so the
  // two never meet as the view moves up.
  return {ward,homeX,homeY,k,x,y,up,tilt:1.45*up,rocketY:y-1.24*h*(1-up)}
}
