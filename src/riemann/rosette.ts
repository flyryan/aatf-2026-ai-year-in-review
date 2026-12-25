import {type C,TAU,ease,pulse,tint,oval,sheet} from '../overture/paint.ts'
import {type View,dissolve,halo,line,sparkle} from './light.ts'
import type {Art,Cel} from './art.ts'
import {rand} from '../stage/math.ts'
import {type Aisle,waves} from './lightfield.ts'
import {windowRadius} from './tracery.ts'
import {emptied} from '../overture/kept.ts'

const flutes=Array.from({length:123},(_,i)=>({
  a:TAU*(i+rand(97*i))/123,h:rand(661*i),slender:rand(123*i),color:i%2?'#ffdda1':'#fffbb1'
}))
export function shafts(c:C,x:number,y:number,r:number,t:number,brightness:number,tilt:number){
  if(brightness<.001)return
  c.save()
  c.translate(x,y);c.rotate(tilt)
  c.globalCompositeOperation='screen'
  const g=tint(c,0,0,r,0,'#ffe7af00','#fff6b9b1','#ffbc65ac','#ffb86733','#ffd27500')
  for(const s of flutes){
    const a=s.a+.186*Math.cos(t*.5+s.h*5)
    const length=r*(1+.34*s.h)
    const b=(.021+.046*s.slender)*length
    c.save()
    c.rotate(a)
    c.globalAlpha=brightness*(.31+.26*Math.cos(s.h*18+t*.89))*(s.slender<.51?.26:.43)
    c.beginPath();c.moveTo(r*.016,0);c.lineTo(length,-b);c.lineTo(length,b);c.closePath()
    c.fillStyle=g;c.fill()
    c.globalAlpha*=.87
    line(c,[0,0],[length,0],1+2.6*s.h,g)
    c.restore()
  }
  c.restore()
}
// Keep the tracery sharp from a distant pinprick all the way to
// full frame. Scaling the 1830px compressed original at each new size
// used to decode it again as the window crossed each power of two.
let panes=new WeakMap<Cel,HTMLCanvasElement[]>()
emptied(()=>{panes=new WeakMap()})
export function windowGlass(source:Cel){
  let levels=panes.get(source)
  if(levels)return levels
  levels=[]
  let w=source.width
  while(w>=48){
    const plate=sheet(w,w)
    plate.drawImage(levels.at(-1)??source,0,0,w,w)
    levels.push(plate.canvas)
    w=Math.ceil(w/2)
  }
  panes.set(source,levels)
  return levels
}
export function clearGlass(source:Cel){
  const levels=panes.get(source)
  if(!levels)return
  panes.delete(source)
  for(const plate of levels)plate.width=plate.height=1
}
export function rosette(c:C,v:View,t:number,art:Art,cam:Aisle){
  const {x,y,r,a,b,e,f}=cam
  const {outbound,inbound}=waves(t)
  const depth=ease(72.62,74.24,t)
  const warmth=pulse(outbound,windowRadius,15)+pulse(inbound,windowRadius,21)
  const approval=ease(88.97,89.48,t)
  const shine=depth*(.21+.52*warmth+.31*approval)+.65*pulse(t,98,.54)
  shafts(c,x,y,r*7.46,t,shine+.21*depth,cam.bank)
  dissolve(c,depth,()=>{
    c.save();c.transform(a,e,-b,-f,x,y)
    const w=r*1.006
    c.beginPath();c.arc(0,0,r,0,TAU);c.clip()
    const levels=windowGlass(art.rosette)
    const glass=levels.findLast(plate=>plate.width>=w*2*v.q)??levels[0]
    c.drawImage(glass,-w,-w,w*2,w*2)
    c.fillStyle='rgba(6,21,61,'+(.49*(1-approval))+')'
    c.fillRect(-r,-r,r*2,r*2)
    c.restore()
  })
  c.save();c.translate(x,y)
  c.globalCompositeOperation='screen'
  dissolve(c,depth*(.35+.23*Math.sin(t*2.68)**2),()=>{
    halo(c,0,0,r*1.71,r*1.71)
    halo(c,0,0,r*.17,r*2.63)
    halo(c,0,0,r*3.3,r*.054,'white')
  })
  dissolve(c,shine,()=>{
    halo(c,0,0,3.11*r,3.11*r)
    halo(c,0,0,5*r,.13*r)
    halo(c,0,0,r*.59,r*.59,'white')
    sparkle(c,0,0,r*.552)
  })
  if(warmth>.001)dissolve(c,warmth,()=>oval(c,0,0,r,r,'#0000',0,8,'#fff4c2'))
  c.restore()
}
