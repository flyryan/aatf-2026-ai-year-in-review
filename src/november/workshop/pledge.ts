import type {Shot} from '../art.ts'
import {type C,type Point,ease,mix,oval,paint,pulse,spot,tint,windowed} from '../../overture/paint.ts'
import {sat,rand,fract} from '../../stage/math.ts'
import {travel} from '../../september/camera.ts'
import {signed,strokes} from '../../october/people/signatures.ts'
import {alpha,bone,brass,camera,copper,dust,edge,flare,ink,label,line,room,star,track} from './stage.ts'
import {hits} from './timing.ts'
import {drawStop} from './stop.ts'

export {drawStop} from './stop.ts'
export const button:Point=[720,500]
const point=([u,v]:Point):Point=>[374+u-.135*v,374+.076*u+.815*v]
const stroke=strokes[2].points.map(([x,y]):Point=>point([128+1.22*(x-605),218+1.36*(y-545)]))
const sign=track(stroke)
export function autograph(t:number){
  const u=sat((t-hits.pen[0])/(hits.pen[1]-hits.pen[0]))
  const progress=mix(u,ease(0,1,u),.22)
  const [x,y]=sign(progress)
  const lift=ease(32,32.59,t)
  const pre=1-ease(30.06,30.7,t)
  return {x:x+66*lift-2*pre,y:y+264*lift-3*pre,progress,contact:pre===0&&lift===0}
}

// Pull back from the shared nib, then settle at the cap of the switch.
export function parisView(w:number,h:number,t:number){
  const {x,y}=autograph(t)
  const read=ease(30.07,30.88,t)
  const wide=ease(31.53,33.16,t)
  const reach=ease(33.58,35.97,t)
  const firstX=mix(x,490,read),firstY=mix(y,486,read)
  const span=travel(t,[[30,25],[30.39,98],[30.98,235],[31.54,293],[32.48,506],[33.19,588],[33.57,578],[34.62,430],[35.46,315],[36,229]])
  const high=travel(t,[[30,26],[30.76,155],[31.29,229],[31.56,237],[32.62,482],[33.3,551],[33.55,542],[34.42,385],[35.27,277],[36,192]])
  return camera(w,h,mix(mix(firstX,566,wide),button[0],reach),
    mix(mix(firstY,331,wide),button[1]-8,reach),span,high)
}

function rain(c:C,t:number){
  c.save()
  c.clip(new Path2D('M435 0H759L749 394L440 365Z'))
  for(let i=1;i<=134;i++){
    const y=396*fract(t*(.79+.64*rand(i*17))+rand(i*61))
    const x=429+374*rand(i*13)-y*.157
    edge(c,[x,y],[x+1.3,y-10.5*rand(i)-1],.42+.33*rand(i*22),'#d9f1f68a')
  }
  for(let i=0;i<11;i++){
    const x=469+rand(i+72)*255,y=277+rand(i*125)*55
    const v=Math.sin(i*3+t*2.34)
    edge(c,[x-v-1,y],[x+v+4,y],.64,'#ffe391a9')
  }
  c.restore()
  for(const [x,y] of [[643,62],[606,247],[652,249],[699,257],[573,265],[715,236],[532,251],[581,300]]){
    flare(c,x,y,6.3,'#ffbf68',.45+.31*Math.sin(y+4.23*t))
  }
}

function paper(c:C,t:number){
  c.save();c.transform(1,.076,-.135,.815,374,374)
  spot(c,119,236,176,29,'#261214b0','#1d111500')
  const cover='M-17 -12L254 -12V257H-17Z'
  paint(c,cover,tint(c,-8,-13,238,243,'#28515a','#17323c','#0d2630'),1.95,ink)
  paint(c,'M-12 -8H248V250H-12Z',null,1.36,'#e0a35e')
  for(let i=3;i>=0;i--){
    c.save();c.translate(i*.8,i*1.65)
    paint(c,'M0 0H237V233L210 244H0Z',i?'#cc9868':tint(c,6,20,246,173,'#ffedbd','#ffefd2','#f7deac','#e8b577'),.81,'#8f5738')
    c.restore()
  }
  paint(c,'M210 244L212 230L237 233Z','#fff4d9',.98,'#b7854e')
  edge(c,[13,16],[221,16],1.3,'#b47c42')
  const title=windowed(t,30.81,31.069,34.311,34.563)
  alpha(c,title,()=>{
    label(c,'Paris Call',118,41,29,'#392222','bold Georgia',199)
    label(c,'for AI Safety and Security',118,66,15.15,'#45312e','700 Gotham',201)
  })
  alpha(c,1-title,()=>spot(c,116,44,167,53,'#fff9db','#fff2bf00'))
  for(let i=0;i<7;i++){
    const y=86+9.1*i
    const len=i===3?108:i===6?140:194
    for(let x=0;x<len;){
      const next=Math.min(len,x+7+26*rand(x+i))
      // Fine, dry nib strokes keep the body copy in texture. The only
      // typeset words on this illustrative pledge are its actual title.
      const mark=new Path2D()
      mark.moveTo(21+x,y+.37)
      for(let j=x;j<next;j+=1.14){
        const nib=rand(33*j+78*i)
        const px=21+j
        mark.quadraticCurveTo(px+.67,y+.93,px+1.2,y-.8-2.4*nib**2)
        mark.lineTo(px+1.2,y+.24)
      }
      paint(c,mark,null,.6,'#5b322aad')
      x=next+3.61
    }
  }
  for(const x of [18,126])for(const y of [183,220])edge(c,[x,y],[x+92,y],.8,'#855531')
  // Anonymous flourishes from the film's calligraphy book. No actual
  // signatures or attributed wording appear on this illustrative prop.
  for(let i=0;i<3;i++){
    const {strokes,ink:color}=signed[i]
    const dx=[511,609,693][i],dy=[302,300,304][i]
    for(const points of strokes){
      line(c,points.map(([x,y])=>[23+(i%2)*108+(x-dx)*1.11,181+36*Math.floor(i/2)+(y-dy)*1.14]),1.59,color)
    }
  }
  c.restore()
  const {progress}=autograph(t)
  if(progress>0){
    const p=new Path2D()
    for(let j=0;j<=progress*173;j++)p.lineTo(...sign(j/173))
    p.lineTo(...sign(progress))
    paint(c,p,null,1.43,'#203757')
  }
}

function nib(c:C,t:number){
  if(t>32.62)return
  const {x,y,contact}=autograph(t)
  const angle=.669+.03*Math.sin(10.3*t)*ease(30,30.56,t)+.216*ease(31.99,32.64,t)
  c.save();c.translate(x,y)
  c.rotate(angle)
  c.save();c.translate(5,3)
  paint(c,'M0 0L-8 24L-11 70V344H12L10 69L8 21Z','#48213647')
  c.restore()
  const brassNib=brass(c,-8,7,9,12)
  paint(c,'M0 0L-7.75 21L-4.9 29H4.9L7.75 21Z',brassNib,.88,ink)
  edge(c,[0,0],[0,17.6],.69,ink)
  oval(c,0,17,1.15,1.15,ink)
  edge(c,[-5,19],[-1.45,7.3],.45,bone)
  edge(c,[5,19],[1.45,7.3],.45,'#7b4928')
  paint(c,'M-8 28L-10 55L-13 68L-12 334H12L13 68L10 55L8 28Z',
    tint(c,-12,28,12,28,'#161a24','#3b575b','#162c36','#0b1723','#25313c'),1.46,ink)
  for(const [y,r] of [[28,9.6],[57,11.4],[62,12.3],[73,13.4],[290,13]]){
    paint(c,'M-'+r+' '+y+'h'+(2*r)+'v4h-'+(2*r)+'Z',copper(c,-r,y,r,y),.68,ink)
  }
  if(contact)spot(c,0,0,2.35,2.13,'#121423','#13162400')
  flare(c,0,0,13.5,'#ffd276',1-ease(30.05,30.56,t))
  star(c,-3.5,18.3,2.7*pulse(t,32.12,.15))
  c.restore()
}
export const approach=(t:number)=>ease(32.56,33.93,t)
export const pledge:Shot=(c,w,h,t,a)=>{
  const f=parisView(w,h,t)
  room(c,f,a['paris-call'])
  rain(c,t)
  paper(c,t)
  nib(c,t)
  drawStop(c,...button,.927,approach(t),t,ease(32.158,32.36,t))
  dust(c,t,383,344,510,359,54)
  c.restore()
}
