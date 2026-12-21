import type {Shot} from '../art.ts'
import {type C,ease,mix,oval,paint,pulse,spot,tint,type as label} from '../../overture/paint.ts'
import {alpha,box,edge} from '../../august/stage.ts'
import {type Foreground,room,link,brass,screw,rectClip,tau,blue,ebony,milk,gilt} from './stage.ts'

// Exactly one hundred new hires in each cohort. Junior badges have both a
// clipped corner and a different ink, so the comparison survives greyscale.
function passes(c:C,t:number,at:number,junior:9|27){
  const gold=new Path2D(),other=new Path2D(),heads=new Path2D(),pins=new Path2D()
  for(let i=0;i<100;i++){
    const x=i%10*18-81,y=Math.floor(i/10)*19
    const elapsed=t-at-.024*i
    const highlighted=i<junior&&elapsed>=0
    const rise=highlighted?3*pulse(elapsed,.06,.071):0
    if(highlighted){
      gold.moveTo(x-7,y-rise)
      gold.lineTo(x+3,y-rise)
      gold.lineTo(x+7,y+4-rise)
      gold.lineTo(x+7,y+16-rise)
      gold.lineTo(x-7,y+16-rise)
      gold.closePath()
    }else other.roundRect(x-7,y,14,16,2)
    heads.moveTo(x+2.5,y+6-rise)
    heads.arc(x,y+6-rise,2.5,0,tau)
    heads.roundRect(x-4,y+9-rise,8,4,2)
    pins.rect(x-2,y-1.5-rise,4,3)
  }
  paint(c,other,'#697e84')
  paint(c,gold,'#ffcf61')
  paint(c,heads,'#192d39')
  paint(c,pins,'#384343')
}

// Both boards descend on the same winch. Take the yoke and both boards
// up together to uncover the calendar without superimposing two dates.
export function lift(top:number,t:number,when:number){
  const down=ease(when-.73,when,t),up=ease(128.44,129.48,t)
  return 200-Math.max(640,544-top)*(1-down+up)+6*pulse(t,when+.04,.095)
}

function cohort(c:C,t:number,top:number,x:number,when:number,date:string,junior:9|27){
  const y=lift(top,t,when)
  if(y+328<top)return
  c.save()
  c.translate(x,y)
  c.rotate(.04*Math.sin(t*4.4)*(1-ease(when,when+1.6,t)))
  for(const dx of [-79,79]){
    link(c,[dx,-1040],[dx,3],4)
    oval(c,dx,10,7,7,ebony,0,2,gilt)
  }
  box(c,-106,13,212,305,10,'#171019ad')
  box(c,-106,5,212,305,10,brass(c,-90,8,102,310),2.3,ebony)
  box(c,-99,12,198,291,7,tint(c,0,10,0,302,'#30454f','#112636','#192c38'),1.5,ebony)
  label(c,date,0,45,24,milk,'700 Gotham','center')
  edge(c,[-88,54],[88,54],1,'#bda276')
  c.save()
  c.translate(0,66)
  passes(c,t,when+.08,junior)
  c.restore()
  alpha(c,ease(when+.08+junior*.024,when+.39+junior*.024,t),()=>{
    label(c,junior+'%',0,294,37,gilt,'900 Gotham','center')
  })
  c.restore()
}

export const hiring:Foreground=(c,w,h,t,a,low,behind)=>{
  if(low)t=127.8
  const pan=ease(123.49,125.31,t),wide=ease(121.46,122.77,t)
  const end=ease(125.49,128.8,t)
  const {top}=room(c,w,h,a['people-reception'],mix(565,668,pan),mix(365,324,wide),
    mix(262,500,pan)-28*end,mix(333,414,pan)-14*end)
  behind?.()
  cohort(c,t,top,555,122.6,'Early 2025',27)
  cohort(c,t,top,781,124.9,'2026',9)
  // The common header slides into view once both denominators are visible.
  const descent=ease(123.85,124.86,t)
  c.translate(668,lift(top,t,124.9)-40-Math.max(465,210-top)*(1-descent))
  for(const x of [-182,182])link(c,[x,-1240],[x,0],7)
  box(c,-221,-34,442,75,7,brass(c,-136,-47,208,54),2,ebony)
  box(c,-216,-29,432,65,3,blue,1.2,ebony)
  label(c,'Junior share of technical hires',0,12,27,milk,'900 Gotham','center',408)
  for(const x of [-208,208])screw(c,x,-20,3.2)
  c.restore()
}

export const ticks=[131.30,131.95,132.60,133.25] as const
const published=21,lastTick=ticks[ticks.length-1]
export function dayAt(t:number){
  return published-ticks.filter(time=>time<=t).length
}

// Keep the public notice in place while the left dial counts back. Each
// click lights one more interval. The plate turns only after the final flap.
export function timelineAt(t:number){
  const part=ease(130.48,131.43,t)
  const rewind=ticks.reduce((sum,time)=>sum+ease(time-.32,time+.27,t),0)
  const flip=ease(lastTick+.28,134.2,t)
  return {part,left:mix(665,550,part),right:mix(665,777,part),rewind,
    days:published-dayAt(t),flip}
}

function wheel(c:C,x:number,y:number,r:number,turn:number,teeth:number){
  c.save()
  c.translate(x,y)
  c.rotate(turn)
  const metal=brass(c,-r,-r,r,r)
  const gear=new Path2D()
  for(let n=0;n<teeth;n++){
    for(let j=0;j<4;j++){
      const a=(n+j*.25)*tau/teeth,v=r*(j===1||j===2?1.03:.93)
      gear.lineTo(v*Math.cos(a),v*Math.sin(a))
    }
  }
  gear.closePath()
  gear.moveTo(r*.79,0)
  gear.arc(0,0,r*.79,0,-tau,true)
  paint(c,gear,metal,2,ebony)
  for(let j=0;j<6;j++){
    c.rotate(tau/6)
    box(c,-r*.062,0,r*.124,r*.837,3,metal,1.7,ebony)
  }
  screw(c,0,0,r*.27)
  c.restore()
}

// A split-flap leaf has two printed faces. The fold happens at the audible
// tick. Preserve the outgoing lower half until the incoming face covers it.
function flap(c:C,t:number,moving:boolean){
  const i=moving?ticks.findIndex(s=>Math.abs(t-s)<.247):-1
  const base=moving?dayAt(t):published
  const top=i<0?base:published-1-i,bottom=i<0?base:published-i
  const turn=i<0?0:Math.cos(Math.PI*ease(ticks[i]-.247,ticks[i]+.247,t))
  function half(day:number,upper:boolean,k=1){
    c.save()
    c.scale(1,k)
    rectClip(c,-89,upper?-69:0,178,69)
    box(c,-88,-68,176,136,4,tint(c,0,-68,0,68,'#fff5d2','#f3e1b9','#e2c597'))
    const ink=day===published-ticks.length?'#742f26':'#1c2d3d'
    label(c,String(day),0,40,118,ink,'900 Gotham','center',160)
    c.restore()
  }
  half(top,true)
  half(bottom,false)
  if(i>=0)half(turn>=0?bottom:top,turn>=0,Math.abs(turn))
  edge(c,[-86,.5],[86,.5],1.8,'#543720ad')
  for(const x of [-86,86])box(c,x-4,-13,8,26,2,brass(c,0,-13,0,13),1,ebony)
}

function calendar(c:C,t:number,x:number,moving:boolean){
  c.save()
  c.translate(x,328)
  box(c,-102,-126,205,274,8,'#100d15bb')
  box(c,-106,-132,212,271,10,brass(c,-55,-111,43,139),3,ebony)
  box(c,-98,-124,196,255,6,tint(c,0,-122,0,132,'#283d4b','#141e29'),2,ebony)
  for(const x of [-88,88])screw(c,x,-114,4)
  label(c,'October',0,-84,27,gilt,'900 Gotham','center')
  flap(c,t,moving)
  alpha(c,moving?ease(lastTick+.25,lastTick+.60,t):1,()=>{
    label(c,moving?'Attempted':'Warning',0,96,24,milk,'900 Gotham','center',173)
    label(c,moving?'attack':'and fix',0,122,24,milk,'900 Gotham','center',173)
  })
  c.restore()
}

function interval(c:C,days:number,flip:number,part:number){
  if(!part)return
  c.save()
  c.translate(664,469)
  c.scale(1,ease(0,.91,part))
  c.translate(0,44)
  box(c,-201,-30,402,70,8,'#100d15bb')
  box(c,-203,-36,406,70,8,brass(c,0,-36,0,34),2,ebony)
  box(c,-195,-29,390,56,4,'#0b141e',2,ebony)
  const hinge=Math.cos(Math.PI*flip)
  c.scale(1,Math.abs(hinge))
  box(c,-180,-25,360,49,2,tint(c,0,-25,0,24,'#344956','#152232','#1d2c39'))
  if(hinge>0){
    for(let i=0;i<ticks.length;i++){
      const x=120-i*80
      box(c,x-30,-13,60,26,4,'#110f15',1.7,'#936e47')
      const lit=i<days
      if(lit)spot(c,x,0,43,29,'#ffc05e96','#ffb85200')
      paint(c,'M'+(x-24)+' 0l10 -9h37v18h-37Z',lit?gilt:'#445769')
    }
  }else{
    paint(c,'M-148 0L-131 -13V-4H-99V4H-131V13Z',gilt)
    label(c,days+' days earlier',28,10,30,milk,'900 Gotham','center',236)
  }
  c.restore()
}

export const php:Shot=(c,w,h,t,a,low)=>{
  if(low)t=136.1
  const {part,left,right,rewind,days,flip}=timelineAt(t)
  const stop=ease(133.33,138.8,t)
  room(c,w,h,a['people-midnight'],mix(665,663,part),mix(330,371,part),
    mix(302,508,part)-41*stop,mix(298,415,part)-34*stop)
  spot(c,658,339,343,335,'#fcb7672c','#ecb86900')
  for(const x of [487,824]){
    edge(c,[x,331],[x,555],23,ebony)
    edge(c,[x,331],[x,555],15,tint(c,x-8,0,x+8,0,'#332e30','#9c7348','#332d2d'))
    box(c,x-26,548,52,14,4,'#574338',2,ebony)
  }
  wheel(c,658,328,166,-rewind*tau/24,24)
  wheel(c,473,443,54,(rewind+.5)*tau/8,8)
  box(c,419,302,481,59,8,brass(c,0,301,0,361),3,ebony)
  box(c,427,316,465,31,3,ebony)
  for(let i=0;i<31;i++){
    const u=435+i*15
    edge(c,[u,320],[u,335],7,'#945a38')
  }
  interval(c,days,flip,part)
  if(part)calendar(c,t,left,true)
  calendar(c,t,right,false)
  c.restore()
}
