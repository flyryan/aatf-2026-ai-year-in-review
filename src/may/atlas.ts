import {type C,type Point,TAU,ease,oval,paint,pulse,spot,tint,type,mix} from '../overture/paint.ts'
import {lens,shot,plate} from '../march/camera.ts'
import {rand} from '../stage/math.ts'
import {field} from './field.ts'
import {proofs} from './timing.ts'
import {orbit,results,sequences,stars,starPath} from './nexus.ts'
import {drawFlare} from '../april/specimen.ts'
import type {Art} from './art.ts'

export function chartFrame(w:number,h:number,t:number){
  const aspect=w/h,tall=aspect<1.12
  const width=(tall?Math.max(655,aspect*829):Math.max(1003,aspect*565))/(1+.054*ease(1.88,9.32,t))
  const u=tall?Math.max(.5,1-330/width):Math.max(.679,1-358/width)
  return shot(w,h,677,257,width,u,tall?.575:.463)
}

function engrave(c:C,t:number){
  const opening=ease(.32,2.32,t)
  c.save()
  c.globalCompositeOperation='screen';c.globalAlpha*=opening
  const [ca,sa]=orbit(t)
  c.transform(ca,sa,-sa,ca,681,230)
  const tilt=1-.505*ease(.2,2.24,t)
  const r=280
  spot(c,0,0,341,192,'#f6c6723b','#ffbe4b18','#fac04b00')
  for(const [n,rad] of [40,81,121,162,200,242,280,288].entries()){
    c.beginPath();c.ellipse(0,0,rad,rad*tilt,0,-.83,-.83+TAU*ease(.2+.053*n,1.84+.053*n,t))
    c.strokeStyle=n===6?'#ffe7aecc':n===7?'#ffc06369':'#ffda8b87'
    c.lineWidth=n===6?1.4:.81;c.stroke()
  }
  c.beginPath()
  for(let i=0;i<144;i++){
    const a=i*TAU/144,x=Math.cos(a),y=Math.sin(a)*tilt,major=i%9===0
    c.moveTo(major?0:(r+1)*x,major?0:(r+1)*y)
    c.lineTo(x*(major?r+12:r+4),y*(major?r+12:r+4))
  }
  c.strokeStyle='#ffda8974';c.lineWidth=.82;c.stroke()
  // The original compass drawing is still visible below its projection.
  c.restore()
  c.save();c.globalAlpha*=opening*.43
  c.transform(.87,.158,-.53,.298,664,402)
  c.strokeStyle='#fffbd6';c.lineWidth=1.6
  for(let n=1;n<=4;n++){
    c.beginPath();c.arc(0,0,54*n,0,TAU);c.stroke()
  }
  c.restore()
}
function light(c:C,image:HTMLCanvasElement,x:number,y:number,size:number){
  c.drawImage(image,x-size,y-size,size*2,size*2)
}
function findings(c:C,i:number,p:Point,t:number){
  const time=t-proofs[i]
  if(time<0)return
  const k=ease(0,.3,time),heat=pulse(time,.072,.23)
  const [x,y]=p
  const label=results[i].label
  const r=23+7*rand(i+52)
  c.save();c.translate(x,y)
  c.save();c.globalCompositeOperation='screen'
  c.globalAlpha*=.69*k+.31*heat
  spot(c,0,0,r*1.73,r*1.73,'#ffeabeaa','#ffc1453f','#f78b2300')
  c.lineWidth=1.71;c.strokeStyle='#ffe6a5'
  c.beginPath();c.arc(0,0,r,-1.48,-1.48+k*TAU);c.stroke()
  c.lineWidth=.7;c.strokeStyle='#ffd6708e'
  c.beginPath();c.arc(0,0,r+3.25,-1.48,-1.48+k*TAU);c.stroke()
  drawFlare(c,0,0,22+44*heat+2.6*Math.cos(3.25*t+i))
  c.restore()
  const unfold=ease(.045,.41,time)
  if(unfold>0){
    c.save()
    c.rotate(-.09+.134*rand(i+6))
    const h=30*unfold
    paint(c,'M0 -2V-'+h,null,3.3,'#302021')
    paint(c,'M-.48 -2V-'+h,null,1.12,'#ffdb82')
    c.translate(1,-h)
    c.scale(unfold,unfold)
    const w=label.length>5?76:label.length>3?63:50
    c.rotate(-.116+.028*Math.cos(t*1.6+i))
    const deflect=2.35*Math.cos(i*1.23+t*1.66)
    const d='M0 0 Q'+(w*.5)+' '+(-6+deflect)+' '+w+' -3 l-6 11 6 11 Q'+(w*.5)+' '+(16+deflect)+' 0 22Z'
    paint(c,d,tint(c,0,0,w,0,'#e7b773','#fff3c1','#eebf84','#ffe7af'),1.1,'#473124')
    type(c,label,w*.46,15.32+deflect*.21,17.2,'#322020','700 Jet','center',w-14)
    oval(c,-1,-1,2,2,'#ffdfa0')
    c.restore()
  }
  c.restore()
}

// A separate strand rests on the chart paper. These are the sequence
// conjectures, not an additional 44 lights in the Erdős sample.
function strand(c:C,t:number,a:Art){
  if(t<sequences[0])return
  c.save()
  c.globalCompositeOperation='screen'
  c.lineWidth=1.31
  let last:Point|undefined
  for(const [i,at] of sequences.entries()){
    if(t<at)break
    const u=i/(sequences.length-1)
    const x=477+334*u+7*Math.sin(4.5*u)
    const y=409+42*u-14*Math.sin(TAU*u+.4)+11*Math.sin(TAU*2.49*u+1.8)
    const heat=pulse(t,at,.168)
    if(last){
      c.strokeStyle='#90e8f1c4'
      c.beginPath();c.moveTo(...last);c.lineTo(x,y);c.stroke()
    }
    last=[x,y]
    const r=8.8+heat*7
    spot(c,x,y,r,r,'#2ce4ffbc','#00ccfb56','#00abff00')
    oval(c,x,y,2.09+.69*heat,2.1+.69*heat,'#9bffff')
    if(heat>.3)light(c,a.specimen.dot,x,y,5.1*heat)
    if(heat>.1)spot(c,x,y,28,18,'#8ddde5aa','#73e7fa00')
  }
  c.restore()
}

export function atlas(c:C,w:number,h:number,age:number,low:boolean,a:Art){
  const t=low?9.34:age
  const appear=ease(0,.98,t)
  if(appear<1)field(c,w,h,11+t,1,a)
  if(!appear)return
  const f=chartFrame(w,h,t),tall=w/h<1.12
  const origin:Point=[f.left+f.width*(tall?.5:.685),f.top+f.width*h/w*(tall?.603:.51)]
  const pitch=(tall?Math.min(.378*w,h*.267):Math.min(.224*w,h*.358))*f.width/(w*Math.sqrt(65))
  c.save();lens(c,f)
  c.globalAlpha*=appear
  plate(c,a.astronomy,f,18,544)
  c.fillStyle=tint(c,0,449,0,619,'#091a2900','#0916269c','#091725')
  c.fillRect(f.left,449,f.width,176)
  if(f.top+h*f.width/w>624){
    c.fillStyle='#091725';c.fillRect(f.left,624,f.width,f.top+h*f.width/w-623)
  }
  c.fillStyle=tint(c,914,0,1035,0,'#08182800','#081828')
  c.fillRect(914,f.top,200,f.width*h/w)
  engrave(c,t)
  const {dot,flare}=a.specimen
  c.save();c.globalCompositeOperation='screen'
  const points=stars.map((_,i)=>starPath(i,t,origin,pitch))
  if(t<2.82){
    c.lineWidth=.97
    for(const [i,[x,y]] of points.entries()){
      const [u,v]=starPath(i,t-.147,origin,pitch)
      if(Math.abs(u-x)+Math.abs(v-y)<2)continue
      c.strokeStyle='#d6f4ff72';c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
    }
  }
  const gold=ease(.86,2.62,t)
  for(const [i,[x,y]] of points.entries()){
    const {d,r}=stars[i]
    const scale=.79+.21*Math.cos(t*(2+2*r)+i)
    const size=mix(.3*pitch,3.4+8.1*r*r,gold)
    c.globalAlpha=appear*(.42+.51*d)*scale
    light(c,d>.6?dot:flare,x,y,size)
    c.fillStyle='#ffdd90'
    c.fillRect(x-1.32*r,y-1.32*r,2.64*r,2.64*r)
  }
  c.globalAlpha=appear
  const x=mix(origin[0],681,ease(.21,2.11,t)),y=mix(origin[1],230,ease(.21,2.11,t))
  spot(c,x,y,105,93,'#ffdb6677','#f4b94939','#f6bc6300')
  drawFlare(c,x,y,mix(3.93*pitch,31,gold)+4*Math.cos(3*t))
  c.restore()
  strand(c,t,a)
  for(let i=0;i<results.length;i++)findings(c,i,points[i],t)
  c.restore()
}
