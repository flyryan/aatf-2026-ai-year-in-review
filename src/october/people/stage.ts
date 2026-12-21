import {type C, type Point, ease, tint, oval, paint, spot} from '../../overture/paint.ts'
import {portrait, shot, lens, plate, edge, alpha} from '../../august/stage.ts'
import {source} from '../../overture/plates.ts'
import type {Shot} from '../art.ts'

export const ebony='#211b22', milk='#fff4d5', blue='#152638', gilt='#ffd681'
export const tau=Math.PI*2
// A moving sign or folder can cover the neighbouring set while the two
// rooms dissolve behind it. Leave the front surface completely opaque.
export type Foreground=(...args:[...Parameters<Shot>,behind?:()=>void])=>void

// The afternoon sun comes through two very different rooms. Match the
// width of the openings and the intersection of their window bars.
export function windowView(clinic:boolean):[number,number,number,number]{
  const k=clinic?167/107:1
  return [clinic?829:812,clinic?172:215,144*k,126*k]
}
export function afternoon(c:C,layer:C,w:number,h:number,u:number){
  const blend=ease(.497,.659,u)
  alpha(c,blend,()=>c.drawImage(layer.canvas,0,0))
  const [x,y,sw,sh]=windowView(false),f=camera(w,h,x,y,sw,sh)
  const k=w/f.width
  alpha(c,ease(.25,.555,u)*(1-ease(.555,.88,u)),()=>{
    c.globalCompositeOperation='screen'
    const cx=(x-f.left)*k,cy=(y-f.top)*k
    spot(c,cx,cy,183*k,158*k,'#ffedb4','#ffdc9180','#f8a04b16','#ff902300')
    spot(c,cx-12*k,cy+39*k,84*k,96*k,'#fff7d0','#ffeab394','#ffa73900')
  })
}

// Compose in plate coordinates (1,000 wide). The action box is kept clear
// of the caption rail on desktop and below the copy on a narrow screen.
export function camera(w:number,h:number,x:number,y:number,sw:number,sh:number){
  const tall=portrait(w,h)
  const span=tall?Math.max(sw/.89,sh*w/h/.47):Math.max(sw/.47,sh*w/h/.79)
  return shot(w,h,x,y,span,tall?.5:.715,tall?.646:.502)
}
export function room(c:C,w:number,h:number,im:HTMLImageElement,x:number,y:number,sw:number,sh:number,base='#0e1a26'){
  const f=camera(w,h,x,y,sw,sh)
  c.save()
  lens(c,f)
  plate(c,f,im,base)
  c.lineCap='round'
  c.lineJoin='round'
  return f
}
export function rectClip(c:C,x:number,y:number,w:number,h:number,r=0){
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  c.clip()
}
export function sprite(c:C,im:HTMLImageElement,width:number){
  c.drawImage(source(im),0,0,width,width*im.naturalHeight/im.naturalWidth)
}
export function brass(c:C,x:number,y:number,x1:number,y1:number){
  return tint(c,x,y,x1,y1,'#784632','#e69c4d','#fff3bd','#bb7641','#573028')
}
export function screw(c:C,x:number,y:number,r:number,angle=.35){
  oval(c,x,y+.22*r,r,r,ebony)
  oval(c,x,y,r,r,brass(c,x-r,y-r,x+r,y+r),0,.15*r,ebony)
  const a=r*.74*Math.cos(angle),b=r*.74*Math.sin(angle)
  edge(c,[x-a,y-b],[x+a,y+b],r*.35,'#54352b')
}
export function link(c:C,a:Point,b:Point,weight:number){
  const [x,y]=a,[x2,y2]=b
  const path='M'+x+' '+y+'L'+x2+' '+y2
  paint(c,path,null,weight+3,ebony)
  paint(c,path,null,weight,brass(c,x+weight*.5,y,x-weight*.5,y))
}
