import {type C,type Point,TAU,oval,tint,spot,pulse} from '../overture/paint.ts'
import {at,view,zoom,lens,plate,portrait,alpha,edge,amber,flare,xy,sky,type Frame} from '../august/stage.ts'
import {source} from '../overture/plates.ts'
import {rand} from '../stage/math.ts'
import {star} from './entrance.ts'

export {at,view,zoom,lens,plate,portrait,alpha,edge,amber,flare,xy,sky,source,rand,star}
export type {Frame}
export const tone='#fff1bb'
export const ink='#241720'
export const muffle='#806149'
export const rem=(n:number)=>n-Math.floor(n)
export const coverScale=(w:number,h:number)=>Math.min(w*.972,h*1.05)
// 1,000 unit wide sets. Use the same camera for the contact shadows and
// all moving parts. Leave space above the performance for portrait text.
export function scope(w:number,h:number,x:number,y:number,span=945,phone=560,wX=.698,wY=.5,pY=.625){
  const small=portrait(w,h)
  const extent=small?Math.max(phone,span*.805*w/h):Math.max(span*.859,span*w/(1.78*h))
  return {w,h,width:extent,left:x-extent*(small?.5:wX),top:y-extent*h/w*(small?pY:wY)}
}
export function set(c:C,f:Frame,im:HTMLImageElement,base=sky){
  c.save();lens(c,f)
  plate(c,f,im,base)
}
export function layer(c:C,im:HTMLImageElement,x:number,y:number,width:number,ax=.5,ay=.5){
  const h=im.naturalHeight/im.naturalWidth*width
  c.drawImage(source(im),x-ax*width,y-ay*h,width,h)
}
export function flecks(c:C,t:number,x:number,y:number,w:number,h:number,count=54,k=1){
  c.save()
  c.globalCompositeOperation='screen'
  for(let i=1;i<=count;i++){
    const p=rem(t*(.018+rand(71*i)*.036)+rand(i*9))
    const a=x+w*(rand(i*3)-.5)+8*Math.sin(t*.67+i)
    const b=y+h*(.5-p)
    const r=.42+rand(i*99)**4*1.07
    alpha(c,k*Math.sin(p*Math.PI)*(.22+.42*pulse(Math.sin(i+t*2),.5,.31)),()=>{
      if(r>1.1)spot(c,a,b,r*6,r*6,'#ffd5927f','#ffac5b00')
      oval(c,a,b,r,r,tone)
    })
  }
  c.restore()
}
export function arc(x:number,y:number,rx:number,ry:number,start:number,end:number,angle=0){
  const p=new Path2D()
  p.ellipse(x,y,rx,ry,angle,start,end)
  return p
}
export function coin(c:C,x:number,y:number,r:number,light=1){
  c.save();c.translate(x,y);c.scale(r/50,r/50)
  oval(c,0,2,50,50,tint(c,-45,0,49,0,'#6a3924','#fcaf40','#99613a','#ffca69','#3c2014'),0,1.5,ink)
  oval(c,0,0,50,50,tint(c,-29,-37,34,36,'#ecc266','#fff6c6','#ba7030','#e4ae52','#ffc75f'),0,.91,'#77411e')
  oval(c,0,0,45,45,'#8556256a',0,1.6,'#fff4b9')
  for(let i=0;i<32;i++){
    c.rotate(TAU/32)
    edge(c,[0,39],[0,43],1.7,'#8f572f')
    edge(c,[1,39],[1,43],1,'#fff5b4')
  }
  oval(c,0,0,36,36,tint(c,-18,-42,31,41,'#a56632','#e7b35b','#fbdd8d','#bd722c'),0,1.36,'#986336')
  if(light)alpha(c,light,()=>star(c,-31,-34,7.26,.13))
  c.restore()
}
