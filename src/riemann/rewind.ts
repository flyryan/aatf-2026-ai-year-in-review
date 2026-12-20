import edit from '../../art/riemann/edit.json' with {type:'json'}
import {type C,ease,mix,oval,paint,pulse,TAU,tint,type as text,windowed} from '../overture/paint.ts'
import {rand,sat} from '../stage/math.ts'
import {dissolve,halo,line,sparkle} from './light.ts'
import {outlook} from './interview.ts'

export const days=(Date.UTC(2026,10,20)-Date.UTC(2026,9,15))/86400000
export const release=edit.cuts.days
export const engage=release-4.35
export const dayEnd=edit.cuts.duet-1.57
// The middle row is a rolling measure of duration, never a calendar.
// Pause on both sides of each change of scale so the equivalence reads.
export const scales=[
  {name:'years',from:outlook,to:1,start:engage,end:engage+1.4},
  {name:'months',from:12,to:2,start:engage+1.96,end:engage+2.61},
  {name:'days',from:60,to:days,start:engage+3.17,end:release}
]
const coast=release-.181
const turn=(s:number)=>{
  const span=release-engage
  if(s<=engage)return 0
  if(s>=release)return 1
  return s<coast?(s-engage)**2/(span*(coast-engage)):
    1-(release-s)**2/(span*(release-coast))
}
export const rewindAngle=(s:number)=>-4*TAU*turn(s)
export const closeIn=(s:number)=>windowed(s,engage+.32,engage+1.89,release-1.2,release+.09)
const speed=(s:number)=>Math.max(0,Math.min((s-engage)/(coast-engage),(release-s)/(release-coast)))

// The drum accelerates out of a detent, runs freely, then brakes at
// the next unit. Each scale moves faster than the last.
export function travel(u:number){
  const attack=.22,brake=.12,rate=1/(1-(attack+brake)/2)
  u=sat(u)
  if(u<attack)return rate*u*u/(2*attack)
  if(u>1-brake)return 1-rate*(1-u)**2/(2*brake)
  return rate*(u-.5*attack)
}
function reading(n:number,name:string){
  return {n,unit:n===1?'year':name}
}
export function durationDrum(s:number){
  for(const [i,d] of scales.entries()){
    if(s<=d.end){
      const n=(d.from-d.to)*travel((s-d.start)/(d.end-d.start))
      const old=d.from-Math.floor(n),next=Math.max(old-1,d.to)
      return {old:reading(old,d.name),next:reading(next,d.name),u:ease(.106,.894,n%1)}
    }
    const next=scales[i+1]
    if(next&&s<next.start)return {
      old:reading(d.to,d.name),next:reading(next.from,next.name),u:ease(d.end+.181,next.start-.169,s)
    }
  }
  const last=reading(days,'days')
  return {old:last,next:last,u:0}
}

export function counter(c:C,s:number){
  const {old,next,u}=durationDrum(s),lift=windowed(s,engage-.27,engage+.29,release+.01,release+.52)
  const flame=pulse(s,release+.08,.37)
  const label=1-ease(engage-.08,engage+.21,s)
  dissolve(c,label,()=>text(c,'ESTIMATE',0,-110,29,'#ffdc8f','600 Jet','center',212))
  dissolve(c,ease(release-.015,release+.236,s),()=>text(c,'ELAPSED',0,-110,29,'#ffdc8f','600 Jet','center',212))
  const edge=tint(c,-141,0,141,0,'#f2bb6500','#f1b15f','#fff7cd','#efb969','#f2bb6500')
  for(const sign of [-1,1]){
    const y=-9+sign*67
    line(c,[-141,y],[141,y],1.5,edge)
    sparkle(c,0,y,8+flame*17)
  }
  // Roll each digit separately, including the carry and the move
  // from two digits to one. Keep all stationary digits sharp.
  const a=String(old.n),b=String(next.n)
  const step=104,base=-9
  c.save()
  c.beginPath();c.rect(-145,base-66,290,132);c.clip()
  for(let index=0;index<Math.max(a.length,b.length);index++){
    const l=a.at(-1-index),r=b.at(-1-index)
    const x=step*(mix(a.length-1,b.length-1,u)*.5-index)
    for(const side of l===r?[0]:[0,1]){
      const digit=side?r:l
      if(!digit)continue
      const angle=l===r?0:(u-side)*1.22
      if(Math.abs(angle)===1.22)continue
      const depth=Math.cos(angle)
      dissolve(c,Math.sqrt(depth)*(1-ease(.96,1.22,Math.abs(angle))),()=>{
        c.translate(x,base+86*Math.sin(angle))
        c.scale(1,depth)
        text(c,digit,0,58,151,'#642c17','900 Gotham','center',107)
        text(c,digit,0,54,151,'#fff6d4','900 Gotham','center',107)
      })
    }
  }
  dissolve(c,lift,()=>{
    c.fillStyle=tint(c,0,base-66,0,base+66,'#041527cd','#00111d00','#00111d00','#00111d00','#041527cd')
    c.fillRect(-113,base-66,226,132)
  })
  c.restore()
  c.save()
  c.beginPath();c.rect(-149,64,298,69);c.clip()
  for(const side of old.unit===next.unit?[0]:[0,1]){
    const name=side?next.unit:old.unit
    const f=old.unit===next.unit?0:u-side
    dissolve(c,1-f*f,()=>{
      text(c,name,0,117+f*74,54,name==='days'?'#fff3ce':'#fee099','700 Gotham','center',281)
    })
  }
  c.restore()
}

// Speed leaves an ice-blue wake behind the pointer. The four complete
// backward turns meet twelve o'clock at the exact end of the countdown.
export function wake(c:C,s:number){
  const v=speed(s),a=rewindAngle(s)-Math.PI/2
  if(v<=0)return
  c.save()
  c.globalCompositeOperation='screen'
  const sweep=new Path2D()
  sweep.arc(0,0,271,a,a+v*1.7)
  for(const [width,opacity] of [[119,.13],[65,.28],[28,.47],[4,.94]]){
    dissolve(c,v*opacity,()=>paint(c,sweep,null,width,'#6ddcff'))
  }
  for(let i=1;i<=56;i++){
    const r=234+rand(i*5)*79,offset=rand(i*31)**2*v*2.7
    const tail=a+offset,light=1-offset/2.7
    const p=new Path2D()
    p.arc(0,0,r,tail,tail+(.038+.37*rand(35*i))*v)
    dissolve(c,light*v,()=>paint(c,p,null,.64+1.74*rand(3*i),'#a2e9ff'))
    if(i%4===0)sparkle(c,Math.cos(tail)*r,Math.sin(tail)*r,14*v*light,tail,'#dcfaff')
  }
  c.restore()
}

// The sky winds up with the movement. At the catch, points peel away
// from the engraved rim along their tangents and turn from blue to gold.
const dust=Array.from({length:296},(_,i)=>({
  a:TAU*rand(87*i),radius:rand(47*i)**1.76,depth:rand(i*71),power:rand(i*17)**3
}))
export function wakeSky(c:C,s:number){
  if(s<=engage||s>=release+1.09)return
  const dt=s-release,phase=rewindAngle(s),v=speed(s)
  const escape=ease(0,1.09,dt),hit=pulse(dt,.058,.177)
  const gold=ease(-.035,.12,dt),bright=Math.max(v,hit)*(1-escape)
  c.save()
  c.globalCompositeOperation='screen'
  for(const [i,p] of dust.entries()){
    const a=p.a+phase*(.26+.32*p.depth)-escape*(.19+p.depth*.49)
    const r=376+p.radius*634+escape*(212+536*p.depth)
    const l=(.055+.29*p.power)*bright
    const amp=(.25+.73*p.power)*Math.max(v,hit)**.84*(1-escape)
    const intensity=(.25+.73*p.power)*gold*(1-escape)
    const trail=new Path2D()
    trail.arc(0,0,r,a,a+l*(1-gold))
    if(gold>0)trail.lineTo((r-92*gold*(1-escape))*Math.cos(a+.083*gold),(r-92*gold*(1-escape))*Math.sin(a+.083*gold))
    c.globalAlpha=amp*(1-gold)
    paint(c,trail,null,1.24+3.1*p.power,'#95d5ff')
    if(gold>0){
      c.globalAlpha=intensity
      paint(c,trail,null,.9+2.45*p.power,'#ffdb84')
    }
    c.globalAlpha=Math.max(amp,intensity)
    const x=r*Math.cos(a),y=r*Math.sin(a)
    if(i%3===0){
      const size=3+12*p.power+hit*11
      halo(c,x,y,size*2,size*2,dt<0?'cyan':'gold')
      sparkle(c,x,y,size,a)
    }
  }
  if(dt>0){
    const r=354+escape*739
    c.globalAlpha=1
    dissolve(c,gold*(1-escape)*.54,()=>oval(c,0,0,r,r,'transparent',0,2.1,'#ffeeb0'))
  }
  c.restore()
}

export function strike(c:C,s:number){
  const dt=s-release
  if(dt<-.19||dt>dayEnd-release)return
  const hit=pulse(dt,.112,.159),heat=ease(0,dayEnd-release,dt)
  c.save();c.globalCompositeOperation='screen'
  dissolve(c,hit,()=>{
    halo(c,0,-271,287,237,'white')
    halo(c,0,-271,576,39)
    sparkle(c,0,-271,161)
  })
  if(dt>0&&heat<1){
    for(const direction of [-1,1]){
      const a=direction*heat*Math.PI-Math.PI/2
      const x=271*Math.cos(a),y=271*Math.sin(a)
      dissolve(c,1-heat**5,()=>{
        halo(c,x,y,96,96)
        sparkle(c,x,y,43,a)
      })
    }
  }
  c.restore()
}
