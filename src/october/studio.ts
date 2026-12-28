import {type C,type Point,type Ink,paint,tint,mix} from '../overture/paint.ts'
import {portrait,source,type Frame,sky,lens} from '../september/stage.ts'

// Frame an object in a 1000-unit painting, keeping the subject inside both
// the caption and transport margins. The camera is shared by the set,
// its moving parts, reflected light, and every point of contact.
export function room(w:number,h:number,x:number,y:number,sx:number,sy:number,zoom=1,u=.693,v=.502,phoneY=.635):Frame{
  const narrow=portrait(w,h)
  const k=zoom*Math.min(w*(narrow?.92:.522)/sx,h*(narrow?.493:.828)/sy)
  return {w,h,width:w/k,left:x-(narrow?.5:u)*w/k,top:y-(narrow?phoneY:v)*h/k}
}
export function enter(c:C,f:Frame,pic:HTMLImageElement,base=sky){
  const {w,h,width,left,top}=f
  const height=width*h/w
  const im=source(pic),bottom=1000*im.height/im.width
  c.save()
  lens(c,f)
  c.fillStyle=base
  c.fillRect(left-2,top-2,width+4,height+4)
  c.drawImage(im,0,0,1000,bottom)
  // Fade overscan inside the picture. Never extrude a row of pixels from
  // the desk or crop the paper in order to cover a wide phone.
  const clear=base+'00'
  if(left<135){
    c.fillStyle=tint(c,0,0,135,0,base,base+'ac',base+'41',clear)
    c.fillRect(-1,-1,137,bottom+2)
  }
  if(left+width>905){
    c.fillStyle=tint(c,905,0,1000,0,clear,base+'32',base+'95',base)
    c.fillRect(904,-1,97,bottom+2)
  }
  if(top<74){
    c.fillStyle=tint(c,0,0,0,74,base,base+'a9',base+'32',clear)
    c.fillRect(-1,-1,1002,76)
  }
  if(top+height>bottom-66){
    c.fillStyle=tint(c,0,bottom-66,0,bottom,clear,base+'3b',base+'b8',base)
    c.fillRect(-1,bottom-67,1002,68)
  }
}
export function polygon(c:C,v:Point[],fill:Ink|null,line=0,stroke:Ink='#241720'){
  const path=new Path2D()
  for(const p of v)path.lineTo(...p)
  path.closePath()
  return paint(c,path,fill,line,stroke)
}

// The same, for the many hundreds in a picture that nobody needs as a path of its own.
export function facet(c:C,v:Point[],fill:Ink|null,line=0,stroke:Ink='#241720'){
  c.beginPath()
  for(const p of v)c.lineTo(p[0],p[1])
  c.closePath()
  if(fill){c.fillStyle=fill;c.fill()}
  if(line){c.lineCap='round';c.lineJoin='round';c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
}

export function bezier(a:Point,b:Point,d:Point,e:Point,t:number):Point{
  const u=1-t
  return [u*u*u*a[0]+3*t*u*u*b[0]+3*t*t*u*d[0]+t*t*t*e[0],
          u*u*u*a[1]+3*t*u*u*b[1]+3*t*t*u*d[1]+t*t*t*e[1]]
}
export const between=([x,y]:Point,[X,Y]:Point,p:number):Point=>[mix(x,X,p),mix(y,Y,p)]
