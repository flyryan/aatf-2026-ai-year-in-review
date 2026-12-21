import {type C,type Ink,type Point,TAU,ease,paint,oval,tint} from '../../overture/paint.ts'
import {source} from '../../overture/plates.ts'
import {portrait} from '../../august/stage.ts'
import {rand} from '../../stage/math.ts'
import {halo,sparkle} from '../../riemann/light.ts'

export {portrait,rand}
export {line,halo,sparkle,track,dissolve,pen} from '../../riemann/light.ts'
export const outline='#24151a'
export const metal=['#44251a','#9f5b25','#ffcb78','#fff2b7','#e59946','#86431d','#39241e']

// The headline owns the left-hand light trap or, on a phone, the sky.
// Keep a square subject between those two limits on intermediate screens.
export function focus(w:number,h:number){
  const p=portrait(w,h)
  return {p,x:w*(p?.5:.711),y:h*(p?.628:.495),span:Math.min(w*(p?.873:.478),h*(p?.494:.79))}
}
export function rule(c:C,x:number,y:number,w:number,h:number,r:number,ink:Ink|null,weight=0,stroke:Ink=outline){
  const rect=new Path2D()
  rect.roundRect(x,y,w,h,r)
  return paint(c,rect,ink,weight,stroke)
}

export function back(c:C,im:HTMLImageElement,w:number,h:number,u:number,v:number,z:number){
  const wide=Math.max(w,h*im.width/im.height)*z
  const high=wide*im.height/im.width
  c.save()
  c.imageSmoothingQuality='medium'
  c.drawImage(source(im),(w-wide)*u,(h-high)*v,wide,high)
  c.restore()
}

// Match the sampling in June. At the lip of the socket several copper
// traces share a pixel, and both cameras must see the same filtered die.
export function chip(c:C,im:HTMLImageElement,width:number,angle:number){
  c.save()
  c.scale(width/1000,width/1000)
  // The dark ceramic layers are behind the painted face. Their thickness
  // projects down the camera axis while the package turns in its socket.
  for(const [depth,ink] of [[26,'#061524'],[19,'#1c3143'],[7,'#426176']] as const){
    c.save()
    c.rotate(-angle);c.translate(0,depth);c.rotate(angle)
    rule(c,-396,-396,792,792,24,ink)
    c.restore()
  }
  c.imageSmoothingQuality='medium'
  c.drawImage(source(im),-500,-500,1000,1000)
  c.restore()
}

export function screw(c:C,x:number,y:number,r:number){
  c.save()
  c.translate(x,y)
  oval(c,0,r*.17,r*1.42,r*1.21,'#160e11af')
  oval(c,0,0,r,r,tint(c,0,-r,0,r,'#fff4bb','#f0ab52','#773819','#3b1e15'),0,.14*r,outline)
  c.rotate((rand(x+3*y)-.5)*TAU)
  rule(c,-.79*r,-.08*r,1.58*r,.28*r,.13*r,'#422014')
  rule(c,-.6*r,.18*r,1.2*r,.076*r,0,'#ffd488')
  c.restore()
}

export function shine(c:C,x:number,y:number,r:number,alpha=1,angle=0){
  if(alpha<.002)return
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.globalCompositeOperation='screen'
  c.globalAlpha*=alpha
  halo(c,0,0,r,r)
  halo(c,0,0,r*2.2,r*.092,'white')
  sparkle(c,0,0,r*.49)
  c.restore()
}

// Stray fibres in the same side light as the objects, moving at three depths.
export function motes(c:C,w:number,h:number,t:number,[x,y]:Point,span:number){
  c.save()
  c.globalCompositeOperation='screen'
  const alpha=c.globalAlpha
  for(let i=1;i<53;i++){
    const z=.38+rand(i*17)
    const u=rand(i*19)*TAU+rads(i)*t*z
    const px=x+span*(1.46*rand(i*47)-.7+.164*Math.cos(u))
    const py=y+span*(1.3*rand(i*73)-.73+.126*Math.sin(u))
    if(px<0||px>w||py<0||py>h)continue
    const d=Math.hypot(x-px,y-py)/span
    c.globalAlpha=alpha*(.21+.16*Math.sin(u*3))*(1-ease(.31,.77,d))
    const r=span*.0024*z
    oval(c,px,py,r,r*.68,'#ffdb99',u)
  }
  c.restore()
}
const rads=(i:number)=>.29+.22*rand(i*9)
