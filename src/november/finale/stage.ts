import {type C,type Point,type Ink,ease,paint,tint,oval,spot,TAU} from '../../overture/paint.ts'
import {portrait} from '../../august/stage.ts'
export {dissolve,track,halo,sparkle,line,pen} from '../../riemann/light.ts'
export {type C,type Point,type Ink,ease,paint,tint,oval,spot,TAU}
export {rand,sat,mod,mix} from '../../stage/math.ts'
export {pulse,type as text,cover,sheet,windowed,stops} from '../../overture/paint.ts'
export {portrait}
export {default as foley} from '../../../art/november/flight.json' with {type:'json'}
export type {Art,Shot} from '../art.ts'

// A common optical axis for the mechanisms. Use about half the frame on
// a wide display and the space underneath the headline on a tall phone.
export function focus(w:number,h:number){
  const tall=portrait(w,h)
  const x=w*(tall?.5:.709),y=h*(tall?.646:.515)
  const k=Math.min(w*(tall?.916:.523),h*(tall?.531:.835))/800
  return {tall,x,y,k}
}
export function rect(c:C,x:number,y:number,w:number,h:number,r:number,fill:Ink|null,line=0,edge:Ink='#241c21'){
  const p=new Path2D();p.roundRect(x,y,w,h,r)
  return paint(c,p,fill,line,edge)
}
export function brass(c:C,y:number,end:number){
  return tint(c,0,y,0,end,'#8a5528','#edbc6e','#ffe6aa','#ce8d42','#7a4826','#3d2a24')
}
export function bolt(c:C,x:number,y:number,r:number,tilt=0){
  oval(c,x,y+r*.27,r*1.11,r*1.08,'#211820')
  oval(c,x,y,r,r,brass(c,y-r,y+r),0,.16*r,'#453022')
  c.save();c.translate(x,y);c.rotate(tilt)
  c.fillStyle='#ffe5a1'
  c.fillRect(-r*.72,0,1.44*r,r*.26)
  c.fillStyle='#462c22'
  c.fillRect(-r*.72,-r*.18,1.44*r,r*.275)
  c.restore()
}
