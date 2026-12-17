import type { Point } from '../content/story.ts'
import {art} from '../ui.ts'
export type Page='home'|'story'|'end'
export type Inputs={
  x:number;y:number;tap:number;adaptor:boolean|null;rain:number|null;tilt:number|null
}
export type Frame = Point & {
  page:Page;t:number;time:number;motion:boolean;moving:boolean;
  w:number;h:number;u:number;cx:number;cy:number;size:number;mobile:boolean;
  ctx:CanvasRenderingContext2D;world:CanvasRenderingContext2D;input:Inputs
}
export const cache: Record<string,HTMLImageElement>={}
export function image(id:string){
  if(!cache[id]){const im=new Image();im.src=art(id);cache[id]=im}
  return cache[id]
}
export const ready=(im:HTMLImageElement)=>im.complete&&im.naturalWidth>0
export function plate(ctx:CanvasRenderingContext2D,id:string,x:number,y:number,w:number,h:number,fx=.5,fy=.5){
  const im=image(id);if(!ready(im))return
  const scale=Math.max(w/im.naturalWidth,h/im.naturalHeight)
  const sw=w/scale,sh=h/scale
  ctx.drawImage(im,(im.naturalWidth-sw)*fx,(im.naturalHeight-sh)*fy,sw,sh,x,y,w,h)
}
export function glow(c:CanvasRenderingContext2D,x:number,y:number,r:number,color:string){
 const grad=c.createRadialGradient(x,y,0,x,y,r)
 grad.addColorStop(0,color);grad.addColorStop(1,'rgba(0,0,0,0)')
 c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2)
}
export function word(c:CanvasRenderingContext2D,s:string,x:number,y:number,size:number,color='white',face='Display',align:CanvasTextAlign='center'){
 c.textAlign=align;c.fillStyle=color;c.font=(face==='Display'?'400 ':'700 ')+size+'px '+face+', sans-serif';c.fillText(s,x,y)
}
