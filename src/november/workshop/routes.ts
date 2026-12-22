import type {Shot} from '../art.ts'
import {type C,type Point,TAU,ease,mix,oval,paint,pulse,spot,tint,windowed} from '../../overture/paint.ts'
import {box,cubic,filament,shot} from '../../august/stage.ts'
import {fract,rand,sat} from '../../stage/math.ts'
import {focus,shine} from '../crossing/stage.ts'
import {alpha,at,bone,brass,camera,edge,flare,gold,ink,jade,label,line,poly,ring,room,screw,track} from './stage.ts'
import {heading,plane,runwayHeight,runwayWidth} from './aircraft.ts'
import {hand} from './reach.ts'
import {hits} from './timing.ts'

// Illustrative controller view. The Washington sample size is a property
// of the trial, never a counter attached to an invented flight.
export const origin:Point=[369,430],destination:Point=[825,225]
const runwayLength=96
const launch=(d:number):Point=>[origin[0]+d*Math.cos(heading),origin[1]+d*Math.sin(heading)]
const fork=launch(runwayLength)
function arc(start:Point,a:Point,b:Point,mid:Point,d:Point,e:Point,end:Point){
  const pts=Array.from({length:129},(_,i)=>i<=64?cubic(start,a,b,mid,i/64):cubic(mid,d,e,end,i/64-1))
  return track(pts)
}
export const previous=arc(fork,[444,244],[442,136],[577,124],[708,112],[821,143],destination)
export const suggestion=arc(fork,[506,353],[631,422],[711,357],[775,305],[797,258],destination)
const endAngle=Math.atan2(-33,28)

export function flight(t:number){
  const approved=t>=hits.accept
  const dt=Math.max(0,t-54),wait=hits.accept-54
  // Begin at the plan's takeoff velocity. The plane is still approaching
  // the branch as the controller considers the amber suggestion.
  const cruise=8,remaining=runwayLength-cruise*wait
  const power=(164/1.02-cruise)*wait/remaining
  const d=cruise*Math.min(wait,dt)+remaining*(1-(1-sat(dt/wait))**power)
  const u=sat((t-hits.accept)/(hits.flyby-hits.accept))
  const k=u===1?1:.052*u+.948*u*u*(1.67-.67*u)
  const after=Math.max(0,t-hits.flyby)
  const a=suggestion(k-.007),b=suggestion(k+.007)
  const angle=after?endAngle:approved?Math.atan2(b[1]-a[1],b[0]-a[0]):heading
  const forward=after*(225+1510*after)
  const p=approved?suggestion(k):launch(d)
  const pos:Point=[p[0]+forward*Math.cos(angle),p[1]+forward*Math.sin(angle)]
  const bank=.11*Math.sin(6*t)*windowed(t,54.4,55.1,56.57,56.85)
    +.54*windowed(k,0,.085,.105,.2)-.69*windowed(k,.3,.62,.65,.87)+.43*ease(.81,1,k)
  return {pos,angle,bank,k,d,approved}
}

export function chartView(w:number,h:number,t:number){
  const establish=ease(54,55.14,t),next=ease(58.39,59.96,t)
  const x=mix(mix(origin[0],615,establish),destination[0],next)
  const y=mix(mix(origin[1],319,establish),destination[1],next)
  const width=mix(mix(runwayWidth,559,establish),199,next)
  const height=mix(mix(runwayHeight,460,establish),171,next)
  const f=camera(w,h,x,y,width,height)
  const {p}=focus(w,h)
  return shot(w,h,x,y,f.width,p?.5:mix(.71,.685,next),p?mix(.64,.61,next):mix(.507,.48,next))
}

// Washington, Baltimore and Richmond on the painted map. Keep the
// twinkling street lights on land, away from the bay.
const cities=[[...destination,71],[899,127,34],[755,516,29]] as const
export const lights=Array.from({length:85},(_,i):Point=>{
  const [x,y,spread]=cities[i%7<4?0:i%7<6?1:2]
  const a=TAU*rand(i+140),r=spread*Math.sqrt(rand(i+48))
  return [x+r*Math.cos(a),y+r*Math.sin(a)]
})
function night(c:C,t:number){
  for(const [i,[x,y]] of lights.entries()){
    const k=.18+.76*(.5+.5*Math.cos(t*3.8+i*1.7))**6
    alpha(c,k,()=>{
      spot(c,x,y,4,3,'#ffd182ba','#ffce7e00')
      oval(c,x,y,.61,.61,gold)
    })
  }
  for(const r of [64,131,218,321,427,536])ring(c,...destination,r,.9,'#acdce236')
  for(let i=0;i<30;i++){
    const a=i*TAU/30
    edge(c,destination,[destination[0]+570*Math.cos(a),destination[1]+570*Math.sin(a)],.58,'#a7dfde1e')
  }
  c.save();c.translate(...destination)
  c.rotate((t-53.91)*.73+1.48)
  const fan=new Path2D()
  fan.moveTo(0,0);fan.arc(0,0,520,-.29,0);fan.closePath()
  paint(c,fan,tint(c,0,0,0,-93,'#80ebcf27','#7ce5c600'))
  edge(c,[0,0],[520,0],.76,'#9effdf57')
  c.restore()
}

export function cell(t:number):Point{
  return [584+2.8*(t-56),269+3.7*Math.sin(t*.61)]
}
function contour(c:C,t:number,r:number,fill:string,edge:string){
  const points:Point[]=[]
  for(let i=0;i<104;i++){
    const a=i*TAU/104
    const k=1+.09*Math.sin(7*a+t*.88)+.07*Math.cos(5*a-1.6*t)+.043*Math.sin(13*a-2.3*t)
    points.push([r*(k*Math.cos(a)-.099*Math.sin(a)),r*.726*k*Math.sin(a)])
  }
  poly(c,points,fill,1.21,edge)
}
function weather(c:C,t:number){
  c.save();c.translate(...cell(t));c.rotate(-.214)
  contour(c,t,107,'#28625a87','#9df0c0ca')
  contour(c,t,95,'#64975999','#c4e682c8')
  contour(c,t,78,'#e5813d99','#ffdc76bc')
  contour(c,t,57,'#d84533ca','#ffb178b3')
  const light=.89*pulse(t,55.05,.098)+pulse(t,56.25,.096)+.8*pulse(t,57.79,.12)
  spot(c,1,8,89,69,'#122434da','#11253600')
  c.save();c.rotate(.214)
  for(let i=1;i<81;i++){
    const x=114*(rand(i*17)-.5),d=fract(rand(i*21)+t*(1.64+rand(i*33)))
    const y=11+51*d
    alpha(c,(1-d)*.82,()=>edge(c,[x,y],[x-3.76,y+12],1.31,'#9fdce4'))
  }
  c.restore()
  // Separate layers of cloud rim, shadow and scattered light expose
  // the rain and the fork only below the nearest cloud bank.
  for(let i=0;i<26;i++){
    const a=i*TAU/26
    const x=58*Math.cos(a)+3*Math.sin(.9*t+i),y=25*Math.sin(a)-5+3*Math.cos(i-t)
    const r=12+9*rand(i*38)
    spot(c,x,y,r*1.71,r*1.32,'#102b3c','#293f55ed','#43667c92','#5a86af00')
  }
  for(let i=0;i<14;i++){
    const x=(rand(i*36)-.5)*103+4*Math.sin(i-t)
    const y=-27+(rand(i+73)-.5)*15-3*Math.cos(t+i*3),r=12+16*rand(i+33)
    spot(c,x,y,r*1.54,r*1.32,'#c5d9dc','#7494a9d0','#38516d8a','#29354d00')
    spot(c,x+6,y+8,r*1.3,r,'#223e59d9','#385a6ead','#253e5800')
  }
  spot(c,-17,-9,83,41,'#253249','#223348bc','#22405c00')
  alpha(c,.57+.43*light,()=>{
    const points:Point[]=[[7,-28],[-17,4],[-3,1],[-23,35],[14,-7],[-1,-4],[15,-28]]
    poly(c,points,'#ffde8a',1.83,'#ffeacb')
    line(c,[[-8,12],[1,15],[5,23],[16,27]],1.89,'#ffdb95')
  })
  alpha(c,light,()=>{
    c.globalCompositeOperation='screen'
    spot(c,-5,-6,82,57,'#ffefbcdc','#e7faff60','#709bff00')
    flare(c,-6,-5,36,'#ffe0a3',.74)
  })
  c.restore()
}

function route(c:C,point:(u:number)=>Point,to:number,color:string,dashed=false){
  const pts=Array.from({length:101},(_,i)=>point(to*i/100))
  c.save()
  if(dashed)c.setLineDash([9,8])
  line(c,pts,6.8,'#091725cc')
  line(c,pts,3.6,color)
  c.restore()
  if(!dashed)filament(c,point,0,to,color,1.51)
}
function airways(c:C,t:number){
  const {approved,k,d}=flight(t)
  const propose=ease(55.09,56.16,t)
  const original=1-.82*ease(hits.accept,hits.accept+.58,t)
  const extend=ease(54.21,55.07,t)
  alpha(c,1-ease(54,54.77,t),()=>{
    c.save();c.translate(...origin);c.rotate(heading)
    box(c,-116,-13,232,26,1,'#577379',.56,'#a4c5ae')
    box(c,-113,-9,226,18,1,'#142a3b',.82,'#d8d3ac')
    c.setLineDash([5.4,4.7])
    edge(c,[-97,0],[97,0],1.02,bone)
    c.restore()
  })
  alpha(c,ease(54.13,54.81,t),()=>{
    edge(c,launch(-224),fork,2.06,'#e0ede4')
    filament(c,u=>launch(mix(-32,d,u)),.16,1,gold,2.2)
    alpha(c,original,()=>{
      route(c,previous,extend,'#95e4eb')
      for(const level of [.16,.43,.82]){
        if(level<extend)oval(c,...previous(level),4.9,4.9,'#204553',0,1.95,'#9ee8ef')
      }
    })
    if(propose>0){
      route(c,suggestion,propose,'#ffdc83',!approved)
      if(!approved)flare(c,...suggestion(propose),20,'#ffd780',.9)
      if(approved)filament(c,suggestion,Math.max(0,k-.22),k,'#fff6cc',2.64)
    }
    oval(c,...fork,6.9,6.9,'#18243a',0,2.15,gold)
    flare(c,...fork,37,'#ffcc54',pulse(t,hits.accept,.21))
  })
}
const key:Point=[831,481]
export function touch(t:number){
  const a=windowed(t,56.03,56.817,56.985,57.59)
  const press=windowed(t,hits.accept-.069,hits.accept,hits.accept+.069,hits.accept+.181)
  const x=mix(1024,key[0],a),y=mix(787,key[1],a)+press*4.5
  return {a,press,x,y}
}
function controller(c:C,t:number){
  const {a,press,x,y}=touch(t)
  const approved=t>=hits.accept
  const offset=106*(1-ease(55.05,55.69,t))+183*ease(58.5,58.99,t)
  c.save();c.translate(0,offset)
  const bottom=520
  box(c,360,445,519,86,14,'#09111ce1')
  box(c,355,436,519,87,12,brass(c,0,436,0,523),2.1,ink)
  box(c,359,440,511,78,10,tint(c,397,440,416,bottom,'#324653','#152733','#0e1f29'),1.5,ink)
  box(c,373,447,249,64,6,tint(c,383,451,466,494,'#143337','#0a2026'),1.5,'#6d8791')
  label(c,'Washington trial',498,464,20.9,bone,'700 Gotham',230)
  label(c,'180 flights',498,493,26.3,gold,'900 Gotham',222)
  for(const u of [366,862])for(const v of [449,508])screw(c,u,v,3.18,u+v)
  box(c,632,446,222,67,8,'#08151b',1.5,'#425b67')
  const top=448+press*4.5
  const color=approved?jade:gold,edgeColor=approved?'#5bc8aa':'#c69053'
  box(c,636,454,214,56,6,approved?'#266a6b':'#7e5135',1.67,ink)
  box(c,636,top,214,56,6,tint(c,0,top,0,top+49,...(approved?
    ['#286b67','#124346','#14393b']:['#765238','#57392b','#482925'])),1.71,edgeColor)
  box(c,639,top+3,208,50,5,null,1.19,color)
  label(c,approved?'Accepted':'Accept route',725,top+29,22.1,color,'900 Gotham',159)
  oval(c,831,top+32,10,10,'#11262e',0,1.62,edgeColor)
  oval(c,831,top+32,6.1,6.1,color)
  flare(c,key[0],top+32,26,color,approved?.47:.31+.58*Math.sin(6.5*t)**2)
  if(a>.001){
    spot(c,x+17,y+19,73,47,'#1a1115cc','#1a111500')
    c.save();c.translate(x,y);c.rotate(1.26-.23*(1-a));c.scale(.757,.757)
    hand(c,t,a)
    c.restore()
  }
  c.restore()
}

export const routes:Shot=(c,w,h,t,a)=>{
  const f=chartView(w,h,t),p=flight(t)
  const reach=ease(59.45,59.964,t)
  room(c,f,a.airspace,'#101e2a')
  night(c,t)
  weather(c,t)
  airways(c,t)
  oval(c,...destination,9,9,'#162833',0,2.45,gold)
  oval(c,...destination,4.5,4.5,gold)
  ring(c,...destination,14.5+4*Math.sin(5.4*t),1.16,'#ffeab486')
  flare(c,...destination,33,'#ffc468',.68+.29*Math.cos(5.34*t))
  alpha(c,windowed(t,55.08,55.62,58.485,58.698),()=>controller(c,t))
  alpha(c,.75*reach,()=>{
    c.fillStyle='#102532'
    c.fillRect(f.left-1,f.top-1,f.width+2,f.width*h/w+2)
  })
  const size=10+10.2*ease(54.09,55.24,t)+34*ease(59.06,59.86,t)
  spot(c,p.pos[0]+3,p.pos[1]+4,size*1.45,size*.93,'#07101db3','#0b152000')
  plane(c,p.pos,p.angle,size,t,p.bank)
  c.restore()
  const {span}=focus(w,h)
  shine(c,...at(f,...destination),span*.138,ease(hits.flyby-.021,59.87,t))
}
