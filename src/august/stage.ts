import {type C, type Point, type Ink,paint,tint,ease,mix} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {shot,lens,type Frame} from '../march/camera.ts'
import {at} from '../june/camera.ts'
import type {AugustArt} from './art.ts'
export {at,lens,shot,type Frame}
export {sky,amber,mint,flare,filament,xy,cubic} from '../july/frame.ts'

export const dark='#071625',cream='#fff7e5'
export type Shot=(c:C,w:number,h:number,t:number,art:AugustArt,low:boolean)=>void
export const portrait=(w:number,h:number)=>w/h<1.12

// Locate the subject, not the centre of its painting. Keep screen direction
// on the pan, and give the portrait title an empty upper third.
export function view(w:number,h:number,x:number,y:number,span:number,phone:number,u=.692,v=.509,py=.628){
  const ratio=w/h
  const world=portrait(w,h)?Math.max(phone,Math.min(1.16*phone,span*.67)*ratio):
    span*Math.max(.87,ratio*.5625)
  const cx=portrait(w,h)?.5:u,cy=portrait(w,h)?py:v
  // Extra wide screens have room to the left, under the type.
  return shot(w,h,x,y,world,Math.max(cx,1-(1000-x)/world),cy)
}

export function zoom(f:Frame,x:number,y:number,k:number,dx=0,dy=0){
  const [u,v]=at(f,x,y)
  return shot(f.w,f.h,x,y,f.width/k,(u+dx)/f.w,(v+dy)/f.h)
}

// Keep the art at native aspect. On overscan, feather the final sliver
// into the same shade as the room instead of extruding the last pixel.
export function plate(c:C,f:Frame,pic:HTMLImageElement,base=dark){
  const {left,top,width,w,h}=f
  const right=left+width,bot=top+width*h/w,im=source(pic),height=1000*im.height/im.width
  c.fillStyle=base;c.fillRect(left-1,top-1,width+2,bot-top+2)
  c.drawImage(im,0,0,1000,height)
  const soft=base+'00'
  if(top<92){
    c.fillStyle=tint(c,0,0,0,91,base,base+'ac',base+'48',soft)
    c.fillRect(-1,-1,1002,93)
  }
  if(bot>height-94){
    c.fillStyle=tint(c,0,height-92,0,height,soft,base+'3f',base+'aa',base)
    c.fillRect(-1,height-93,1002,94)
  }
  if(left<96){
    c.fillStyle=tint(c,0,0,93,0,base,soft)
    c.fillRect(-1,-1,96,height+2)
  }
  if(right>945){
    c.fillStyle=tint(c,947,0,1000,0,soft,base)
    c.fillRect(945,-1,56,height+2)
  }
}

export function box(c:C,x:number,y:number,w:number,h:number,r:number,fill:Ink|null,weight=0,stroke='#17161d'){
  const p=new Path2D()
  p.roundRect(x,y,w,h,Math.max(0,r))
  paint(c,p,fill,weight,stroke)
}
export function edge(c:C,a:Point,b:Point,width:number,color:Ink){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath()
  c.moveTo(...a);c.lineTo(...b);c.stroke()
}

// Map any point onto a tilted flat rectangle by projective interpolation.
// Both the light source and the object receiving it use the same map.
export function plane(a:Point,b:Point,d:Point,e:Point){
  const [x,y]=a,dx=b[0]-d[0],dy=b[1]-d[1],ex=e[0]-d[0],ey=e[1]-d[1]
  const m=x-b[0]+d[0]-e[0],n=y-b[1]+d[1]-e[1],det=dx*ey-ex*dy
  const f=(m*ey-ex*n)/det,g=(dx*n-m*dy)/det
  const x1=(1+f)*b[0]-x,y1=(1+f)*b[1]-y,x2=(1+g)*e[0]-x,y2=(1+g)*e[1]-y
  return (u:number,v:number):Point=>[(x+x1*u+x2*v)/(1+f*u+g*v),(y+y1*u+y2*v)/(1+f*u+g*v)]
}
export function alpha(c:C,a:number,draw:()=>void){
  if(a<.001)return
  c.save();c.globalAlpha*=Math.min(a,1)
  draw();c.restore()
}

// The seam moves with the direction of the camera. Both paintings stay
// opaque under it so even the brightest shot has no frame of black.
export function wipe(c:C,next:C,u:number,direction:number,slope=.17){
  const {width:w,height:h}=c.canvas
  if(u<=0)return
  if(u<1){
    next.save()
    const band=.45*w,margin=band+h*Math.abs(slope)
    const x=mix(w+margin,-margin,ease(0,1,u)),y=h*.5
    const p=direction<0?w-x:x
    const grad=next.createLinearGradient(p-band*direction,y-band*slope,p+band*direction,y+band*slope)
    for(const v of [0,.16,.32,.5,.68,.84,1])grad.addColorStop(v,'rgba(0,0,0,'+ease(0,1,v)+')')
    next.globalCompositeOperation='destination-in';next.fillStyle=grad;next.fillRect(0,0,w,h);next.restore()
  }
  c.drawImage(next.canvas,0,0)
}
