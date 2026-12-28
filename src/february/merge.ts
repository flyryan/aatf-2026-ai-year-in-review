import {type C,type Paints,ease,keys,pulse,spot,tint} from '../overture/paint.ts'
import {Drawer,lens,type View} from './drawer.ts'
import {emptied} from '../overture/kept.ts'

let cabinet:Drawer|undefined
emptied(()=>{cabinet=undefined},'february')
export function prepareDrawer(p:Paints){
  if(!cabinet)cabinet=new Drawer(p.desk,p.stock)
}

function reviewer(c:C,stamp:HTMLImageElement,v:View,t:number){
  if(t<.44||t>=3.49)return
  // Keep the knuckles rigid around the stamp. Pivot the wrist above the
  // short side of its footprint on approach and lift clear before retreat.
  const incoming=1-ease(.51,1.8,t)
  const retreat=ease(2.74,3.37,t)
  const lift=keys(t,[[0,1],[1.92,.61],[2.13,.69],[2.29,.58],[2.55,0],[2.633,0],[2.81,.41],[3.23,.99]])
  const x=incoming+retreat
  const k=v.size
  const angle=-.028+.09*incoming-.064*retreat+.029*lift
  const contact=v.project(.198,.087,.031)
  const cx=contact.x+k*(x*1.83+.021*lift)
  const cy=contact.y-k*(lift*.446+incoming*.18-retreat*.04)+k*pulse(t,2.56,.047)*.012
  c.save()
  c.translate(cx,contact.y)
  c.rotate(Math.atan2(v.sy*Math.sin(v.spin),Math.cos(v.spin)))
  const opacity=(1-x)*(.77-.31*lift)
  c.globalAlpha*=Math.min(1,Math.max(0,opacity))
  spot(c,.085*k,(.023+.126*lift)*k,.448*k,.167*k,'#270f07e8','#1b0d0bb8','#1c0b0400')
  c.restore()
  c.save()
  c.translate(cx,cy);c.rotate(angle);c.scale(k*.00172,k*.00172)
  c.drawImage(stamp,-359,-463,1000,562.5)
  c.restore()
}
export function drawMerge(c:C,w:number,h:number,t:number,reduced:boolean,p:Paints,stamp:HTMLImageElement){
  prepareDrawer(p)
  const time=reduced?(t<3.15?2.78:7.89):t
  const v=lens(w,h,time)
  c.save()
  c.drawImage(p.desk,p.desk.width*.217,p.desk.height*.42,p.desk.width*.671,p.desk.height*.54,0,0,w,h)
  c.fillStyle=tint(c,w*.3,0,w,h,'#0c181bcc','#50221239','#351611b3');c.fillRect(0,0,w,h)
  cabinet!.draw(c,v,time)
  c.save()
  c.globalCompositeOperation='multiply'
  const ring=c.createRadialGradient(v.ox,v.oy,Math.min(w,h)*.13,v.ox,v.oy,Math.hypot(w,h)*.74)
  ring.addColorStop(0,'#fff9e8');ring.addColorStop(.47,'#e6b47e');ring.addColorStop(1,'#413244')
  c.fillStyle=ring;c.fillRect(0,0,w,h)
  c.restore()
  reviewer(c,stamp,v,time)
  c.restore()
}
