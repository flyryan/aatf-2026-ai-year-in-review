import type {Shot} from '../art.ts'
import {type C,type Point,ease,mix,paint,spot,tint} from '../../overture/paint.ts'
import {sat,rand,fract} from '../../stage/math.ts'
import {travel} from '../../september/camera.ts'
import {signed,strokes} from '../../october/people/signatures.ts'
import {alpha,camera,dust,edge,flare,ink,label,line,portrait,room,track} from './stage.ts'
import {hits} from './timing.ts'
import {drawStop} from './stop.ts'
import {pen} from './pen.ts'

export {drawStop} from './stop.ts'
export const button:Point=[720,500]
const point=([u,v]:Point):Point=>[374+u-.135*v,374+.076*u+.815*v]
const stroke=strokes[2].points.map(([x,y]):Point=>point([128+1.22*(x-605),218+1.36*(y-545)]))
const sign=track(stroke)
export function autograph(t:number){
  const u=sat((t-hits.pen[0])/(hits.pen[1]-hits.pen[0]))
  const progress=mix(u,ease(0,1,u),.33)
  const tip=sign(progress)
  const pre=1-ease(30.065,hits.pen[0],t)
  const lift=12*pre+23*ease(hits.pen[1],32.21,t)
  const withdraw=ease(32.023,32.485,t)
  const x=tip[0]+12*pre+430*withdraw
  const y=tip[1]-lift+328*ease(32.055,32.5,t)
  // Let the nib turn in the fingers as it travels through the loops.
  const dx=mix(stroke[0][0],stroke.at(-1)![0],progress)-tip[0]
  const dy=mix(stroke[0][1],stroke.at(-1)![1],progress)-tip[1]
  const angle=1.824-.002*dx+.005*dy-.121*pre+.16*withdraw
  return {x,y,angle,tip,lift,progress,contact:lift===0}
}

// Pull back from the shared nib, then settle at the cap of the switch.
export function parisView(w:number,h:number,t:number){
  const {x,y}=autograph(t)
  const read=ease(30.07,30.88,t)
  const wide=ease(31.94,33.16,t)
  const reach=ease(33.58,35.97,t)
  const firstX=mix(x,483,read),firstY=mix(y,487,read)
  const span=travel(t,[[30,25],[30.39,98],[30.98,227],[31.73,242],[32.025,260],[32.367,426],[32.6,514],[33.19,588],[33.57,578],[34.62,430],[35.46,315],[36,229]])
  const high=travel(t,[[30,26],[30.76,155],[31.29,183],[31.73,190],[32.025,206],[32.367,344],[32.62,482],[33.3,551],[33.55,542],[34.42,385],[35.27,277],[36,192]])
  const frame=camera(w,h,mix(mix(firstX,566,ease(31.93,32.433,t)),button[0],reach),
    mix(mix(firstY,331,wide),button[1]-8,reach),span,high)
  // Keep the unseen writer just beyond the right edge, even on a square
  // display, until the tip has been lifted clear of the signature.
  const limit=travel(t,[[30.7,609],[31.5,634],[32,678],[32.36,985]])
  const follow=read*(1-ease(32,32.36,t))
  frame.left-=Math.max(0,frame.left+frame.width-limit)*follow
  return frame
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

function paper(c:C,t:number,upright:boolean){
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
  // On an upright picture the page moves down from under the caption. Its title
  // comes out of the shade there, so that it never stands behind the words.
  alpha(c,upright?ease(30.43,30.55,t):1,()=>{
    label(c,'Paris Call',118,41,29,'#392222','bold Georgia',199)
    label(c,'for AI Safety and Security',118,66,15.15,'#45312e','700 Gotham',201)
  })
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
  const {progress,tip}=autograph(t)
  if(progress>0){
    const p=new Path2D(),down=new Path2D()
    let [x,y]=sign(0)
    p.moveTo(x,y)
    for(let j=1;j<=Math.ceil(progress*256);j++){
      const [u,v]=j>=progress*256?tip:sign(j/256)
      p.lineTo(u,v)
      if(v-y>.16*Math.abs(u-x)){down.moveTo(x,y);down.lineTo(u,v)}
      x=u;y=v
    }
    paint(c,p,null,1.01,'#203757')
    paint(c,down,null,1.71,'#203757')
  }
}
export const approach=(t:number)=>ease(32.56,33.93,t)
export const pledge:Shot=(c,w,h,t,a)=>{
  const f=parisView(w,h,t)
  room(c,f,a['paris-call'])
  rain(c,t)
  paper(c,t,portrait(w,h))
  drawStop(c,...button,.927,approach(t),t,ease(32.158,32.36,t))
  if(t<32.5)pen(c,t,autograph(t))
  // The camera carries the page under the caption. It sinks into the shade
  // there, so that its title never stands behind the words.
  if(!portrait(w,h))alpha(c,ease(34.75,35.2,t),()=>{
    const {left,top,width}=f,right=left+.47*width
    c.fillStyle=tint(c,left,0,right,0,'#0a1824','#0a1824','#0a1824f5','#0a182400')
    c.fillRect(left,top,right-left,width*h/w)
  })
  dust(c,t,383,344,510,359,54)
  c.restore()
}
