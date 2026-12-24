import {smooth as ease, mix} from '../stage/math.ts'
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
export function type(c:C,txt:string,x:number,y:number,size:number,color:string,font='900 Gotham',align:CanvasTextAlign='left',limit?:number) {
  // WebKit can cache the first invisible glyph run through the entire
  // fade until a layout pass. Draw text only once it has visible ink.
  if(c.globalAlpha<.001)return
  c.save()
  c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic'
  // Jet carries the few signs that Gotham and Work lack.
  c.font=font.replace(' ', ' '+size+'px ')+', Jet, sans-serif'
  if(limit && c.measureText(txt).width>limit)c.fillText(txt,x,y,limit)
  else c.fillText(txt,x,y)
  c.restore()
}
// Asked for the finer scaling, Safari makes a new smaller copy for every call,
// a fifth of a millisecond each. Halve a picture that is drawn many times a
// frame once, and draw plainly from the copy nearest to the size shown.
type Picture=HTMLImageElement|HTMLCanvasElement
const safari=typeof navigator!=='undefined'&&/^Apple/.test(navigator.vendor)
const copies=new WeakMap<Picture,Picture[]>()
function halved(im:Picture,times:number){
  const list=copies.get(im)??[im]
  while(list.length<=times){
    const last=list[list.length-1],c=sheet(Math.max(1,last.width>>1),Math.max(1,last.height>>1))
    c.drawImage(last,0,0,c.canvas.width,c.canvas.height)
    list.push(c.canvas)
  }
  copies.set(im,list)
  return list[times]
}
export function scaled(c:C,im:Picture,sx:number,sy:number,sw:number,sh:number,x:number,y:number,w:number,h:number){
  if(!safari||c.imageSmoothingQuality!=='medium'){c.drawImage(im,sx,sy,sw,sh,x,y,w,h);return}
  const m=c.getTransform(),shrinks=sw*sh/Math.abs(w*h*(m.a*m.d-m.b*m.c))
  const small=halved(im,Math.max(0,Math.min(8,Math.round(Math.log2(shrinks)/2)))),k=small.width/im.width
  c.imageSmoothingQuality='low'
  c.drawImage(small,sx*k,sy*k,sw*k,sh*k,x,y,w,h)
  c.imageSmoothingQuality='medium'
}
// Where light is added, multiplied or laid on softly, Safari takes up to forty
// times as long over a gradient as over a picture of it. Paint each glow once.
const glows=new Map<string,HTMLCanvasElement>()
export function glow(c:C,x:number,y:number,rx:number,ry:number,...colors:string[]){
  if(!safari){spot(c,x,y,rx,ry,...colors);return}
  const kind=colors.join()
  let picture=glows.get(kind)
  if(!picture){
    const s=sheet(512,512)
    spot(s,256,256,256,256,...colors)
    glows.set(kind,picture=s.canvas)
  }
  c.drawImage(picture,x-rx,y-ry,2*rx,2*ry)
}
export function cover(c:C,im:HTMLImageElement|HTMLCanvasElement|ImageBitmap,w:number,h:number,x=.5,y=.5){
  const k=Math.max(w/im.width,h/im.height)
  c.drawImage(im,(w-im.width*k)*x,(h-im.height*k)*y,im.width*k,im.height*k)
}
