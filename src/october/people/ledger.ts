import type {Shot} from '../art.ts'
import {type C,ease,mix,oval,paint,pulse,spot,tint,type as label} from '../../overture/paint.ts'
import {alpha,box,edge} from '../../august/stage.ts'
import {room,link,brass,screw,rectClip,tau,blue,ebony,milk,gilt} from './stage.ts'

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

function cohort(c:C,t:number,x:number,when:number,date:string,junior:9|27){
  const k=ease(when-.73,when,t)
  if(k===0)return
  c.save()
  c.translate(x,200+(1-k)*786-9*pulse(t,when+.05,.11))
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

export const hiring:Shot=(c,w,h,t,a,low)=>{
  if(low)t=127.8
  const pan=ease(123.49,125.31,t),wide=ease(121.46,122.77,t)
  const end=ease(125.49,128.8,t)
  room(c,w,h,a['people-reception'],mix(565,668,pan),mix(365,324,wide),
    mix(262,500,pan)-28*end,mix(333,414,pan)-14*end)
  cohort(c,t,555,122.6,'Early 2025',27)
  cohort(c,t,781,124.9,'2026',9)
  // The common header slides into view once both denominators are visible.
  const descent=ease(123.85,124.86,t)
  c.translate(668,160-465*(1-descent))
  for(const x of [-182,182])link(c,[x,-1240],[x,0],7)
  box(c,-221,-34,442,75,7,brass(c,-136,-47,208,54),2,ebony)
  box(c,-216,-29,432,65,3,blue,1.2,ebony)
  label(c,'Junior share of technical hires',0,12,27,milk,'900 Gotham','center',408)
  for(const x of [-208,208])screw(c,x,-20,3.2)
  c.restore()
}

export const ticks=[131.30,131.95,132.60,133.25] as const
export function dayAt(t:number){
  return 21-ticks.filter(time=>time<=t).length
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
  const base=moving?dayAt(t):21
  const top=i<0?base:20-i,bottom=i<0?base:21-i
  const turn=i<0?0:Math.cos(Math.PI*ease(ticks[i]-.247,ticks[i]+.247,t))
  function half(day:number,upper:boolean,k=1){
    c.save()
    c.scale(1,k)
    rectClip(c,-89,upper?-69:0,178,69)
    box(c,-88,-68,176,136,4,tint(c,0,-68,0,68,'#fff5d2','#f3e1b9','#e2c597'))
    label(c,String(day),0,40,118,'#1c2d3d','900 Gotham','center',160)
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
  if(!moving)label(c,'Disclosure',0,111,25,milk,'900 Gotham','center',175)
  else alpha(c,ease(133.3,133.74,t),()=>{
    label(c,'Attempt',0,111,25,milk,'900 Gotham','center',175)
  })
  c.restore()
}

export const php:Shot=(c,w,h,t,a,low)=>{
  if(low)t=135.9
  const part=ease(130.48,131.43,t)
  const stop=ease(133.33,135.48,t)
  const rewind=ticks.reduce((sum,time)=>sum+ease(time-.32,time+.27,t),0)
  const x=mix(665,777,part),left=mix(665,550,part)
  room(c,w,h,a['people-midnight'],mix(665,661,stop),330,
    mix(302,511,part)-39*stop,mix(298,372,part)-43*stop)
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
  if(part)calendar(c,t,left,true)
  calendar(c,t,x,false)
  c.restore()
}
