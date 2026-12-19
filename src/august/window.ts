import {type C, type Point,ease,mix,oval,paint,spot,tint,type,windowed} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {carriageWindow} from '../july/passenger.ts'
import {cues} from './timing.ts'
import {type Shot,alpha,amber,at,box,cream,dark,edge,filament,flare,lens,mint,plate,portrait,view,zoom} from './stage.ts'

const phrase=['Meet','me','by','the','window.']
const device=[570,302] as Point
function phoneCam(w:number,h:number,t:number){
  const q=ease(31.13,33.1,t),dive=ease(36.92,39.22,t)**1.7
  // Let the phone share the sill with Skunky even on a tall display.
  // The extra headroom belongs above the window, never between its rails.
  const tall=1-ease(.463,.786,w/h)
  const f=view(w,h,570+56*tall,297-67*tall,926,443-29*tall,.555,.492,.602+.027*tall)
  return zoom(f,...device,.838+.193*q+.065*ease(33,37,t)+6.1*dive,w*.087*dive)
}
export const cameraDot=(w:number,h:number,t:number)=>at(phoneCam(w,h,t),570,139)
const words:Point[]=[[-60,-20],[9,-20],[-60,10],[-25,10],[-60,40]]
function translation(c:C,t:number,low:boolean){
  c.save();c.translate(...device)
  // Keep the display registered to the camera notch.
  const pane=new Path2D()
  pane.roundRect(-71,-173,142,316,13)
  c.clip(pane)
  paint(c,pane,tint(c,-61,-152,30,148,'#0d1d29','#102c3c','#0c1525'))
  const glow=windowed(t,32.26,32.96,35.5,36.81)
  c.save()
  c.beginPath();c.moveTo(0,-163);c.lineTo(-85,60);c.lineTo(85,60);c.closePath()
  c.clip()
  spot(c,0,-145,83,209,'#60b5ac3e','#4ac6d019','#0dbbe400')
  c.restore()
  oval(c,0,-163,4.4,4.4,'#040710',0,.4,'#577d89')
  oval(c,-.7,-163.8,1.9,1.9,'#67a5bd')
  oval(c,55,-158,2,2,mint)
  flare(c,0,-163,14,mint,.81*glow)
  type(c,'ASL',-60,-102,17,mint,'700 Gotham')
  edge(c,[-18,-108],[-.5,-108],1.5,mint)
  paint(c,'M-6 -112L-2 -108L-6 -104',null,1.5,mint)
  type(c,'English',5,-102,15,cream,'700 Gotham','left',57)
  for(const x of [-58,58])for(const y of [-83,-55]){
    edge(c,[x,y],[x-Math.sign(x)*7,y],1,'#7cbbb5')
    edge(c,[x,y],[x,y-(y+69)*.45],1,'#7cbbb5')
  }
  // No invented hand gestures or keyboard. Each translated word appears
  // in the same order as the pulses below the front-facing camera.
  for(let i=0;i<6;i++){
    const u=(t*.73+i/6)%1
    alpha(c,(.15+.69*glow)*Math.sin(Math.PI*u),()=>{
      edge(c,[-46,-77+17*u],[46,-77+17*u],1.12,mint)
    })
  }
  for(let i=0;i<phrase.length;i++){
    const [x,y]=words[i]
    const on=low?1:ease(cues.words[i]-.018,cues.words[i]+.17,t)
    alpha(c,on,()=>type(c,phrase[i],x,y+3*(1-on),22.6,cream,'700 Gotham','left',i===0?63:121))
  }
  edge(c,[-58,86],[58,86],.8,'#82bbb75f')
  box(c,-21,134,42,2,1,'#fff9debe')
  c.restore()
}

export const phone:Shot=(c,w,h,t,a,low)=>{
  const f=phoneCam(w,h,t)
  c.save();lens(c,f);plate(c,f,a.cloudport)
  c.save();c.globalCompositeOperation='screen'
  spot(c,728,239,155,106,'#fffaca89','#ffd46a30','#ffbd3600')
  c.restore()
  c.save();c.translate(573,493);c.rotate(-.181)
  spot(c,-43,7,170,28,'#0a0705f3','#2a0c04ab','#1b080100')
  c.restore()
  // The cradle faces the lens. Its far foot rests a little higher
  // along the sloping wooden ledge. Both contact patches share the skew.
  c.transform(1,-.077,0,1,0,570*.077)
  for(const x of [497.5,642.5])spot(c,x,495,21.7,3.7,'#080506ed','#17070893','#13040000')
  spot(c,570,494,112,9,'#121016f2','#200b0596','#15100c00')
  c.drawImage(source(a.handset),426,92,288,432)
  translation(c,t,low)
  c.restore()
  const size=portrait(w,h)?.59+.14*(1-ease(.46,.76,w/h)):.921
  const arrive=low?1:ease(31.52,32.95,t)*(1-ease(36.47,37.89,t))
  c.save();c.translate(w*(1-size),h*(1-size));c.scale(size,size)
  carriageWindow(c,w,h,83.76+.66*(t-32),low,a.passenger,arrive,size)
  c.restore()
}

const bars=[
  {label:'Less exposed to AI',change:10,color:'#9bcac9'},
  {label:'More exposed to AI',change:-11,color:'#e7a687'}
]
export function chartPos(w:number,h:number){
  const narrow=portrait(w,h)
  const scale=narrow?Math.min(w/477,h/804):Math.min(w/933,h/589)
  const x=w*(narrow?.5:.697)
  const y=h*(narrow?.621:.51)
  return {scale,x,y}
}
export const work:Shot=(c,w,h,t,a,low)=>{
  const {x,y,scale}=chartPos(w,h)
  const leave=low?0:ease(45.13,46.93,t)
  c.save()
  c.fillStyle=dark;c.fillRect(0,0,w,h)
  const k=scale*(1+leave*.14)
  c.translate(x-w*.43*leave,y);c.scale(k,k)
  spot(c,0,4,478,449,'#213746','#12273a','#07162500')
  const start=low?1:ease(38.13,39.12,t)
  for(let i=-4;i<=4;i++){
    edge(c,[i===0?-140:-222,i*35],[222,i*35],.87,i===0?'#bfd4dc':'#98acc01d')
  }
  type(c,'US payrolls, ages 22–25',0,-165,26,cream,'700 Gotham','center',432)
  const color='#dddfdf'
  type(c,'Nov 2022',-218,180,20.3,color,'600 Jet')
  type(c,'Jun 2026',218,180,20.3,color,'600 Jet','right')
  edge(c,[-140,0],[140,0],2.5,'#efddbe')
  oval(c,-140,0,5.6,5.6,cream)
  type(c,'0%',-160,6.3,18.2,color,'600 Jet','right')
  for(let i=0;i<2;i++){
    const {label,change,color}=bars[i]
    const pr=low?1:ease(cues.compare[i]-.16,cues.compare[i]+1.33,t)
    const endpoint=change*(-11.3)
    const point=(u:number):Point=>[mix(-140,140,u),u*endpoint*pr]
    // A straight comparison of the two endpoints. No invented monthly
    // observations or changing sample sizes along either segment.
    const [tx,ty]=point(start)
    const path=new Path2D()
    path.moveTo(-140,0);path.lineTo(tx,0);path.lineTo(tx,ty)
    paint(c,path,tint(c,0,0,0,endpoint,color+'01',color+'14'))
    edge(c,[-140,0],[tx,ty],3.1,color)
    oval(c,tx,ty,6.35,6.35,color,0,1.85,dark)
    alpha(c,low?1:ease(.06,.68,pr),()=>{
      type(c,label,126,ty+(i===0?-6:13),20.3,color,'700 Gotham','right',236)
      type(c,(change>0?'+':'−')+Math.abs(change)+'%',tx+14,ty+9,26.3,color,'900 Gotham','left',76)
    })
  }
  c.restore()
}
