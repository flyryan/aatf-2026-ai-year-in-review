import {type C,ease,mix} from '../overture/paint.ts'
import {lens,closeup} from './camera.ts'
import {inDisplay,photoPlane} from './desktop.ts'
import {model,atRest,photograph,onCoast,onBoard} from './windmill.ts'
import {harborCamera} from './harbor.ts'
import {game} from '../windmill/draw.ts'
import {emptied} from '../overture/kept.ts'

const coast=document.createElement('canvas')
let oldPhoto:HTMLImageElement|undefined
emptied(()=>{oldPhoto=undefined;coast.width=0},'march')
let pose:DOMMatrix
function resolve(w:number,h:number,photo:HTMLImageElement){
  if(oldPhoto===photo&&w===coast.width&&h===coast.height)return
  coast.width=w;coast.height=h;oldPhoto=photo
  const q=coast.getContext('2d',{alpha:false})!
  lens(q,closeup(w,h));inDisplay(q,1);photoPlane(q)
  photograph(q,photo)
  q.translate(onCoast.x,onCoast.y);q.scale(onCoast.k,onCoast.k)
  pose=q.getTransform()
}
// The blades, cap and tower remain a single continuous object while the
// sea on the monitor turns over, tile by tile, to reveal the wooden model.
export function reveal(c:C,w:number,h:number,t:number,plaster:HTMLImageElement,board:HTMLImageElement,photo:HTMLImageElement){
  resolve(w,h,photo)
  const f=harborCamera(w,h,t)
  game(c,f,{board,plaster},'march',t,false,{hideMill:true})
  const cols=w<h?9:13,rows=w<h?13:9
  const pivot=pose.e/w
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=Math.round(w*i/cols),y=Math.round(h*j/rows)
    const a=Math.round(w*(i+1)/cols)-x,b=Math.round(h*(j+1)/rows)-y
    const d=Math.hypot((i+.5)/cols-pivot,((j+.5)/rows-.5)*.82)
    const start=.039+.548*d
    const u=ease(start,start+.289,t)
    if(u>=1)continue
    if(u<=0){c.drawImage(coast,x,y,a,b,x,y,a,b);continue}
    const sn=Math.sin(Math.PI*.5*u),cs=Math.cos(Math.PI*.5*u)
    c.save()
    c.translate(x,y+b*.5)
    c.transform(1,0,(.5-(i+.5)/cols)*sn*.162,cs,0,-b*cs*.5)
    c.drawImage(coast,x,y,a,b,0,0,a,b)
    c.fillStyle='rgba(66,27,14,'+.49*u+')'
    c.fillRect(0,0,a,b)
    c.restore()
    const r=Math.min(u*4,(1-u)*7,1)
    c.fillStyle='rgba(252,192,103,'+r*.93+')'
    c.fillRect(x,y+b*(.5+.5*cs),a,Math.max(1.5,.058*b)*sn)
  }
  const u=ease(.015,.906,t)
  const k=w/f.width
  c.save()
  c.transform(mix(pose.a,onBoard.k*k,u),pose.b*(1-u),pose.c*(1-u),mix(pose.d,onBoard.k*k,u),
    mix(pose.e,(onBoard.x-f.left)*k,u),mix(pose.f,(onBoard.y-f.top)*k,u))
  model(c,plaster,0,0,1,atRest)
  c.restore()
}
