import {rush} from './smear.ts'
import {type C,TAU,mix,ease,cover,pulse,paint,tint,oval} from '../overture/paint.ts'
import {gold,mint,glass,bound,contact,lights} from '../october/shutters.ts'
import {rand} from '../stage/math.ts'
import {type View,dissolve,halo,line,sparkle,track,vignette,flash} from './light.ts'
import type {Art} from './art.ts'
import {armillary,metal,ring} from './brass.ts'
import {balcony} from './balcony.ts'

export const shut=33.87
export const stop=(t:number)=>bound(29)*(1-ease(31.44,shut,t))
export function focus(v:View,t:number){
  const {w,h}=v
  // Distance to the glass (its radius is one), then distance to the
  // balcony. The witness only enters the shot as we clear the bridge.
  const back=track(t,[[29,.073],[30,.135,.21],[30.77,.62,.935],[31.93,1.072,.062],[32.69,1.091],[33.76,.87,-.444],[34.84,.094]])
  const settle=ease(30.15,31.82,t)
  const r=Math.min(h*.236,w*.363)/back
  const axis=.333+.036*ease(1.54,1.89,h/w)
  const sy=mix(h*.5+r*160/glass.rx,h*axis,settle)
  const y=mix(sy,h*.5,ease(33.22,34.62,t))
  const depth=back-.425,actor=depth>0?1/depth:Infinity
  const feet=y+(h*.899-h*axis)*.658*actor
  return {x:w/2,y,r,back,feet,actor,settle}
}

// Both carriages are the ones from October. Their shoes meet at the
// crown and the sill. The stars have always been on the central wire.
function limit(c:C,b:number,t:number){
  const end=contact(b),start=bound(29)
  const width=Math.min(64,b*.98)
  const beat=pulse(t,shut,.21)
  c.save()
  c.beginPath();c.rect(b,-339,215-b,678);c.clip()
  c.fillStyle=tint(c,b,-.4,215,0,'#00d6c855','#409eae21','#348fa312')
  c.fillRect(b,-339,215-b,678)
  for(let i=-8;i<=8;i++){
    const y=i*27,n=i%4===0
    line(c,[b,y],[214,y],n?1.5:.86,n?'#96ece6ec':'#93eae86b')
    line(c,[214,y-4],[214,y+4],1.16,'#c2ebedc0')
  }
  line(c,[214,-257],[214,257],1.3,'#95eded8c')
  if(start-b>.01)line(c,[start,-310],[start,310],1.2,'#b6fff559')
  c.restore()
  c.save()
  c.globalCompositeOperation='screen'
  halo(c,b,0,124,419,'cyan')
  const grad=tint(c,0,-end,0,end,'#53f1ff00','#5df4ffb2','#bffffc','#38e6ec85','#4ceafd00')
  for(let j=1;j<=20;j++){
    const x=b-width*j/21
    const bend=8*Math.sin(j*4.76+t*1.5)*Math.min(1,width/54)
    const filament=new Path2D()
    filament.moveTo(x,-end)
    filament.bezierCurveTo(x-bend,-124,x+bend,96,x,end)
    dissolve(c,(1-j/21)*.24,()=>paint(c,filament,null,2.17,grad))
  }
  line(c,[b,-end],[b,end],2+beat*4,mint)
  for(let i=0;i<5;i++){
    const y=(end-24)*Math.sin(t*1.66+i*1.26)
    halo(c,b,y,5,43+21*rand(i),'cyan')
  }
  c.restore()
  for(const dy of [-1,1]){
    c.save();c.scale(1,dy);c.translate(b,end)
    const angle=Math.atan2(b*glass.ry/glass.rx,end*glass.rx/glass.ry)
    c.rotate(-angle)
    paint(c,'M-19 1L-16 -10L-9 -14H9L16 -10L19 1Z',tint(c,-19,0,19,0,...metal),1.7,'#251615')
    c.rotate(angle)
    paint(c,'M-7 -8L-5 -29L0 -37L5 -29L7 -8Z',tint(c,-7,0,7,0,...metal),1.45,'#1f1211')
    oval(c,0,-13,6.1,6.1,'#16565c',0,2,'#eeaf52')
    halo(c,0,-14,7,7,'cyan')
    c.restore()
  }
}

function lens(c:C,art:Art,t:number){
  const b=stop(t),lit=ease(32.97,shut,t),force=pulse(t,34.07,.36)
  const large=Math.PI*2
  const band=(near:boolean)=>{
    armillary(c,436,.38+.077*Math.sin(t*3),-.63+.16*(t-31),near,5,-.66*t,lit)
    armillary(c,480,.595+.153*Math.sin(2*t-5),.8-.083*(t-32),near,6.6,.37*t,lit)
  }
  // The light from the wire, first on the glass and then on the brass before it.
  const glow=()=>dissolve(c,.53+force*.43,()=>{
    halo(c,0,0,120+164*lit,455)
    halo(c,0,0,24+25*lit,462)
  })
  band(false)
  c.save()
  c.beginPath();c.ellipse(0,0,383,371.4,0,0,large);c.clip()
  c.drawImage(art.vault,-glass.x,-glass.y,1000,750)
  c.restore()
  c.save()
  c.beginPath();c.ellipse(0,0,glass.rx,glass.ry,0,0,TAU);c.clip()
  c.fillStyle=tint(c,-b,0,b+.01,0,'#21988840','#0079b225','#0a8e903b')
  c.fillRect(-b,-338,2*b,676)
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1)
    limit(c,b,t)
    c.restore()
  }
  c.globalCompositeOperation='screen'
  glow()
  line(c,[0,-336],[0,336],1.86+3*lit,gold)
  for(const [i,l] of lights.entries()){
    const y=l.y-glass.y
    const r=l.size*(.8+.23*Math.sin(i*12+t*4)+lit*.96)
    oval(c,0,y,Math.max(1,.31*r),Math.max(1,.31*r),gold)
    halo(c,0,y,2.9*r,2.9*r)
    sparkle(c,0,y,r)
  }
  const rise=-160+160*ease(32.04,shut,t)
  halo(c,0,rise,71+lit*77,73+lit*56)
  halo(c,0,rise,289,6+lit*12)
  sparkle(c,0,rise,9+9*Math.cos(t*2.28)**2+lit*42)
  c.restore()
  // The pierced ring and the gear turn in front of the glass. The tracks, their
  // shoes and the wire end behind them, as they do under October's brass rim.
  ring(c,art,1,423.1,.25-.137*t,.9677)
  ring(c,art,2,380.3,.1*t,.968)
  c.save()
  c.beginPath();c.ellipse(0,0,glass.rx,glass.ry,0,0,TAU);c.clip()
  c.globalCompositeOperation='screen'
  c.globalAlpha*=mix(.3,1,lit)
  glow()
  c.restore()
  band(true)
}

// Toward the end the camera dives into the light behind the glass. The brass races
// outwards around it, and a long exposure turns its fretwork into streaks.
export function onrush(v:View,t:number){
  return .04*Math.max(0,Math.log(focus(v,t+.01).r/focus(v,t-.01).r)/.02-.6)
}
export function observatory(c:C,v:View,t:number,art:Art){
  const {x,y,r,feet,actor,settle,back}=focus(v,t)
  const {w,h}=v
  const charge=ease(32.43,34.09,t),hit=pulse(t,34.16,.24)
  c.save()
  c.translate(w*.5,h*.5)
  const k=1+.34*(1.1-back)
  c.scale(k,k)
  c.translate(-w*.5,-h*.5)
  cover(c,art.gallery,w,h)
  c.restore()
  c.fillStyle=tint(c,0,0,0,h,'#0a162704','#09133225','#080919aa')
  c.fillRect(0,0,w,h)
  c.save()
  c.translate(x,y)
  const scale=r/glass.rx
  c.scale(scale,scale)
  c.save();c.globalCompositeOperation='screen'
  dissolve(c,.44+charge*.45,()=>{
    halo(c,0,0,930,687,'cyan')
    halo(c,0,25,508,520)
  })
  c.restore()
  lens(c,art,t)
  c.restore()
  c.save()
  c.globalCompositeOperation='screen'
  const time=t-30
  for(let i=0;i<166;i++){
    const a=rand(i*6)*TAU+.017*time,d=(.92+rand(i*29)*2.84)*r
    const u=x+d*Math.cos(a),b=y+d*Math.sin(a)-time*(3+8*rand(47*i))
    if(u<0||u>w||b<0||b>h)continue
    const rad=(1.7+11*rand(17*i)**6)*(.72+.28*Math.sin(31*i+2*t))
    dissolve(c,settle*.78,()=>{
      halo(c,u,b,rad,rad)
      if(i%3===0)sparkle(c,u,b,.62*rad)
    })
  }
  c.restore()
  // The hall far behind hardly moves and stays sharp, and so does Skunky, who is
  // painted afterwards.
  if(t>33)rush(c,x*v.q,y*v.q,onrush(v,t),1.75*r*v.q)
  if(Number.isFinite(actor)&&feet-actor*h*.39<h){
    c.save()
    c.translate(x,feet)
    const m=h*.000364*actor
    c.scale(m,m)
    const b=stop(t)
    balcony(c,art,t,settle,charge,[b*scale/m,(y-feet+(contact(b)-14)*scale)/m])
    c.restore()
  }
  vignette(c,v,.74-.54*hit)
  flash(c,v,1-ease(29.6,30.84,t),'black')
}
