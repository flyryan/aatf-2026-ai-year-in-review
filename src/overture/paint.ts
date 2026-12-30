import {smooth as ease, mix} from '../stage/math.ts'
import {guard,painted} from './kept.ts'
import {faintless} from './faint.ts'
export {ease,mix}
export type C = CanvasRenderingContext2D
export type Ink = string | CanvasGradient | CanvasPattern
export type Point = [number, number]
export const TAU = 2 * Math.PI
export const ink = '#151319'
export const assets = ['head','tail','torso','studio','studio-phone','desk','stock','skyline','crest','trendai','arm'] as const
export type Paints = Record<typeof assets[number], HTMLImageElement>
export const windowed = (t:number,a:number,b:number,c:number,d:number) => ease(a,b,t)*(1-ease(c,d,t))
export const pulse = (t:number,at:number,dt:number) => Math.exp(-(((t-at)/dt)**2))
export function keys(t:number, list:Point[]) {
  let [a,x]=list[0]
  for (let i=1;i<list.length;i++){
    const [b,y]=list[i]
    if(t<=b)return mix(x,y,ease(a,b,t))
    a=b;x=y
  }
  return x
}
export function sheet(w:number,h:number){
  const el=document.createElement('canvas')
  el.width=w;el.height=h
  return el.getContext('2d')!
}
export function stops(g:CanvasGradient,colors:string[]){
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
}
export function tint(c:C,x:number,y:number,x1:number,y1:number,...colors:string[]){
  return stops(c.createLinearGradient(x,y,x1,y1),colors)
}
export function spot(c:C,x:number,y:number,rx:number,ry:number,...colors:string[]){
  c.save();c.translate(x,y);c.scale(rx,ry)
  c.fillStyle=stops(c.createRadialGradient(0,0,0,0,0,1),colors)
  c.fillRect(-1,-1,2,2)
  c.restore()
}
export function paint(c:C,p:Path2D|string,fill?:Ink|null,weight=0,stroke:Ink=ink) {
  const path=typeof p==='string'?new Path2D(p):p
  if(fill){c.fillStyle=fill;c.fill(path)}
  if(weight){c.lineCap='round';c.lineJoin='round';c.strokeStyle=stroke;c.lineWidth=weight;c.stroke(path)}
  return path
}
export function oval(c:C,x:number,y:number,rx:number,ry:number,fill:Ink,angle=0,weight=0,stroke:Ink=ink) {
  const path=new Path2D()
  path.ellipse(x,y,rx,ry,angle,0,TAU)
  return paint(c,path,fill,weight,stroke)
}
// Jet carries the few signs that Gotham and Work lack. Georgia is the device's own, and a phone
// with Android has none: there its own book face comes first, or a newspaper looks typewritten.
export const beside=(font:string)=>font.endsWith(' Georgia')?',serif,Jet':',Jet,sans-serif'
export function type(c:C,txt:string,x:number,y:number,size:number,color:string,font='900 Gotham',align:CanvasTextAlign='left',limit?:number) {
  // WebKit can cache the first invisible glyph run through the entire
  // fade until a layout pass. Draw text only once it has visible ink.
  if(c.globalAlpha<.001)return
  c.save()
  c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic'
  c.font=font.replace(' ', ' '+size+'px ')+beside(font)
  if(limit && c.measureText(txt).width>limit)c.fillText(txt,x,y,limit)
  else c.fillText(txt,x,y)
  c.restore()
}
type Picture=HTMLImageElement|HTMLCanvasElement
export const safari=typeof navigator!=='undefined'&&/^Apple/.test(navigator.vendor)
if(safari)faintless()
// Draw a cut of a picture that may reach past the picture's edge. A browser has to
// shorten the place it goes to by as much as the cut. Safari on an iPad left the
// place as it was, and all of October's meadow stood twice as tall. So Safari is
// never asked for more than there is (tests/pieces.mjs plays the film to see to it).
export function within(c:C,im:Picture|ImageBitmap,sx:number,sy:number,sw:number,sh:number,x:number,y:number,w:number,h:number){
  const wide='naturalWidth' in im?im.naturalWidth:im.width,high='naturalHeight' in im?im.naturalHeight:im.height
  if(!safari||sx>=0&&sy>=0&&sx+sw<=wide&&sy+sh<=high){c.drawImage(im,sx,sy,sw,sh,x,y,w,h);return}
  const l=Math.max(0,sx),t=Math.max(0,sy),r=Math.min(wide,sx+sw)-l,b=Math.min(high,sy+sh)-t
  if(r>0&&b>0)c.drawImage(im,l,t,r,b,x+(l-sx)*w/sw,y+(t-sy)*h/sh,r*w/sw,b*h/sh)
}
// Asked for the finer scaling, Safari makes a new smaller copy for every call,
// a fifth of a millisecond each. Halve a picture that is drawn many times a
// frame once, and draw plainly from the copy nearest to the size shown.
// Like everything kept they are empty after a stop of the graphics process (kept.ts).
let copies=new WeakMap<Picture,Picture[]>(),listening=false
function halved(im:Picture,times:number){
  const list=copies.get(im)??[im]
  while(list.length<=times){
    const last=list[list.length-1],c=sheet(Math.max(1,last.width>>1),Math.max(1,last.height>>1))
    c.drawImage(last,0,0,c.canvas.width,c.canvas.height)
    list.push(c.canvas)
    if(!listening&&'addEventListener' in c.canvas){listening=true;guard(()=>{},()=>{copies=new WeakMap()})}
  }
  copies.set(im,list)
  return list[times]
}
function copy(c:C,im:Picture,from:number,to:number){
  const m=c.getTransform(),shrinks=from/Math.abs(to*(m.a*m.d-m.b*m.c))
  return halved(im,Math.max(0,Math.min(8,Math.round(Math.log2(shrinks)/2))))
}
export function scaled(c:C,im:Picture,sx:number,sy:number,sw:number,sh:number,x:number,y:number,w:number,h:number){
  if(!safari||c.imageSmoothingQuality!=='medium'){within(c,im,sx,sy,sw,sh,x,y,w,h);return}
  const small=copy(c,im,sw*sh,w*h),k=small.width/im.width
  c.imageSmoothingQuality='low'
  within(c,small,sx*k,sy*k,sw*k,sh*k,x,y,w,h)
  c.imageSmoothingQuality='medium'
}
// One of many pieces of a picture. Safari takes thirty times as long over a cut
// between two pixels as over one along them. So take in the whole pixels around
// the piece and draw it that much larger, and nothing in it moves.
export function piece(c:C,im:Picture,sx:number,sy:number,sw:number,sh:number,x:number,y:number,w:number,h:number){
  if(!safari||c.imageSmoothingQuality!=='medium'){within(c,im,sx,sy,sw,sh,x,y,w,h);return}
  const small=copy(c,im,sw*sh,w*h),k=small.width/im.width
  const [u,wide]=whole(sx*k,sw*k,small.width),[v,high]=whole(sy*k,sh*k,small.height),p=w/(sw*k),q=h/(sh*k)
  c.imageSmoothingQuality='low'
  c.drawImage(small,u,v,wide,high,x+(u-sx*k)*p,y+(v-sy*k)*q,wide*p,high*q)
  c.imageSmoothingQuality='medium'
}
export function whole(from:number,size:number,limit:number):[number,number]{
  const start=Math.max(0,Math.floor(from+1e-6))
  return [start,Math.max(1,Math.min(limit,Math.ceil(from+size-1e-6))-start)]
}
// Where light is added, multiplied or laid on softly, Safari takes up to forty
// times as long over a gradient as over a picture of it. Paint each glow once.
const glows=painted(colors=>{
  const s=sheet(512,512)
  spot(s,256,256,256,256,...colors.split('|'))
  return s.canvas
})
export function glow(c:C,x:number,y:number,rx:number,ry:number,...colors:string[]){
  if(safari)c.drawImage(glows(colors.join('|')),x-rx,y-ry,2*rx,2*ry)
  else spot(c,x,y,rx,ry,...colors)
}
export function cover(c:C,im:HTMLImageElement|HTMLCanvasElement|ImageBitmap,w:number,h:number,x=.5,y=.5){
  const k=Math.max(w/im.width,h/im.height)
  c.drawImage(im,(w-im.width*k)*x,(h-im.height*k)*y,im.width*k,im.height*k)
}
