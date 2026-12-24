import {type C,type Ink,type Point,paint,ease,oval,spot,tint,mix,pulse,type} from '../overture/paint.ts'
import {dolly,lens,shot} from '../march/camera.ts'
import {base,hub,link} from '../may/grippers.ts'
import type {Vec} from '../may/folding.ts'
import {bottom,dust,surround} from './camera.ts'
import type {JuneArt} from './art.ts'
import {type InsertArm,type Station,bench,stations,dieHeight,rigAt,pinLength,sharedCode,socket,tries} from './pins.ts'
import {events} from './timing.ts'

const edge='#151b23',chrome=['#302b2d','#8f8d88','#f3f4dd','#ada79c','#575455','#c1c2af']
const enamel=['#745c45','#d3ae79','#fff4cc','#c2a476','#51453a']
const graphite=['#152530','#35444b','#50646a','#1e2933']
const path=(v:Vec[])=>{
  const q=new Path2D()
  for(const p of v){const b=bench(p);q.lineTo(b.x,b.y)}
  return q
}

function block(c:C,x:number,y:number,z:number,w:number,d:number,depth:number,color:Ink){
  const a=x-w,b=x+w,l=y-d,r=y+d,base=z-depth
  const side=path([[a,r,z],[a,r,base],[a,l,base],[b,l,base],[b,r,base],[b,r,z]])
  side.closePath()
  paint(c,side,'#152028',1.32,edge)
  const lip=path([[a,l,z],[b,l,z],[b,l,base],[a,l,base]])
  lip.closePath()
  paint(c,lip,'#273139',1.34,edge)
  const top=path([[a,r,z],[b,r,z],[b,l,z],[a,l,z]])
  top.closePath()
  paint(c,top,color,1.46,edge)
  paint(c,path([[a,r,z],[a,l,z],[b,l,z]]),null,1.01,'#ffefd483')
}

// Project rings in the plane of the table. The die, the bore and the
// reflection on its rim all follow the same oblique plane.
function disc(c:C,center:Vec,r:number,color:Ink,rule=0,stroke:Ink=edge){
  const [x,y,z]=center
  const p=bench(center),a=bench([x+r,y,z]),b=bench([x,y+r,z])
  c.save()
  c.transform(a.x-p.x,a.y-p.y,p.x-b.x,p.y-b.y,p.x,p.y)
  oval(c,0,0,1,1,color,0,rule/(r*p.k),stroke)
  c.restore()
}
// Engrave a word in the plane of the table, or of a plate lying on it.
function engrave(c:C,text:string,[x,y,z]:Vec,size:number,color:string){
  const p=bench([x,y,z]),a=bench([x+1,y,z]),b=bench([x,y-1,z])
  c.save();c.transform(a.x-p.x,a.y-p.y,b.x-p.x,b.y-p.y,p.x,p.y)
  type(c,text,0,0,size,color,'700 Jet','center');c.restore()
}
// Agent 1 works with the robot nearest to us. The count runs up the bench.
export const agent=(s:Station)=>8-s.i
// All eight share their code through one Git repository. Its name is set into
// the bench where the rail between them ends.
function repository(c:C){
  const y=64
  block(c,0,y,6,45,24,6,'#33434d')
  engrave(c,'Git',[0,y-11,6],35,'#ffe0a0')
}
function stand(c:C,s:Station){
  const {center:x,at:y,hole,side}=s
  const p=bench([x,y,0])
  spot(c,p.x,p.y+3,p.k*261,p.k*116,'#190c0a9c','#1218247a','#01101a00')
  const steel=tint(c,p.x-133*p.k,p.y-73*p.k,p.x+81*p.k,p.y+84*p.k,'#596975','#354656','#4a6270','#6b7b7e','#394751')
  block(c,x,y,8,189,124,8,steel)
  for(const i of [-1,1])for(const j of [-1,1]){
    const pt:Vec=[x+175*i,y+j*107,8]
    disc(c,pt,6.5,'#af9b79',.81)
    disc(c,pt,3.5,'#291f21')
  }
  const [u,v]=hole,q=bench(hole)
  const pad=tint(c,q.x-49*q.k,q.y-8*q.k,q.x+61*q.k,q.y+29*q.k,...graphite)
  block(c,u,v,18,64,89,10,pad)
  block(c,u,v,dieHeight,43,61,24,tint(c,q.x-37*q.k,q.y-31*q.k,q.x+24*q.k,q.y+35*q.k,'#564d46','#92836d','#bbae8c','#9d8f7b','#6d6960'))
  for(const u1 of [-1,1])for(const v1 of [-1,1]){
    disc(c,[u+31*u1,v+41*v1,dieHeight],4.27,'#564d49',.66)
  }
  disc(c,hole,18.1,'#403331',.74)
  disc(c,hole,15.85,'#efce87')
  disc(c,hole,12.82,'#0c0c14',.74)
  const lamp:Vec=[x+17*side,y-88,8]
  disc(c,lamp,15,'#867358',.9)
  disc(c,lamp,11,'#102531',1.23)
  engrave(c,'AGENT '+agent(s),[x-73*side,y-111,8],25,'#e9dcb4')
  return lamp
}

function head(c:C,p:InsertArm){
  const q=bench(p.contact)
  c.save();c.translate(q.x,q.y);c.scale(q.k,q.k)
  paint(c,'M-13 -60H13V-33H-13Z',tint(c,-13,0,13,0,...enamel),1.74)
  paint(c,'M-15 -54H15V-47H-15Z',tint(c,-15,0,15,0,'#252d36','#648d8c','#394d50'),1.22)
  for(const side of [-1,1]){
    c.save();c.scale(side,1)
    const gap=11*p.jaw
    const jaw=new Path2D()
    jaw.moveTo(10,-34);jaw.lineTo(17,-34);jaw.lineTo(18+gap,-11);jaw.lineTo(14+gap,5)
    jaw.lineTo(9+gap,5);jaw.lineTo(9+gap,-10);jaw.closePath()
    paint(c,jaw,tint(c,11,0,17+gap,0,...chrome),1.73)
    paint(c,'M'+(10+gap)+' -6v10',null,2.56,'#18171f')
    oval(c,13+gap,-12,3.4,3.4,'#716254',0,.88)
    c.restore()
  }
  paint(c,'M-17 -39Q0 -42 17 -39L21 -32L18 -22Q0 -18 -18 -22L-21 -32Z',
    tint(c,-20,0,20,0,'#302f31','#686458','#93846a','#3f3b36'),1.74)
  paint(c,'M-16 -35Q-2 -32 17 -35',null,1.23,'#fffdce9d')
  for(const x of [-14,14])oval(c,x,-29,2.76,2.76,'#d2b790',0,1)
  oval(c,0,-29,4,4,p.ready>.6?'#a7ffda':p.miss>.1?'#fd8837':'#fff39d',0,1.45)
  spot(c,0,-29,19,19,p.ready>.6?'#46ffce70':'#ff9d455e','#12260000')
  c.restore()
}
function pin(c:C,p:InsertArm){
  const {x,y,k}=bench(p.tip)
  const z=pinLength-p.inserted
  c.save();c.translate(x,y-p.inserted*k);c.scale(k,k)
  // Only the portion above the bore is visible. Keep the jaws at the
  // same distance from the top until the pin seats and they open.
  paint(c,'M-9 0Q-8 6 0 6Q9 6 9 0V-'+z+'H-9Z',tint(c,-9,0,9,0,...chrome),1.54,'#232128')
  oval(c,0,-z,9,4.09,'#bdb7a2',0,1.32)
  paint(c,'M-8 -'+(z-25)+'q6 4 16 0v7q-8 4 -16 0Z',tint(c,-8,0,8,0,...enamel),.84)
  c.restore()
}

function station(c:C,t:number,s:Station){
  const p=rigAt(t,s),lamp=stand(c,s)
  const foot=bench(s.foot),target=bench(s.hole),k=foot.k
  c.save()
  c.globalAlpha=.22+.58*ease(78,0,p.tip[2]-dieHeight)
  spot(c,target.x+(p.tip[0]-s.hole[0])*k,target.y,42*k,18*k,'#160e19ce','#21131300')
  c.restore()
  base(c,p,bench)
  link(c,p.shoulder,p.elbow,25,p.side,false,bench)
  hub(c,p.shoulder,24,p.side,false,bench)
  link(c,p.elbow,p.wrist,21,p.side,true,bench)
  hub(c,p.elbow,23,p.side,false,bench)
  if(p.miss>.001||p.ready>.001){
    const alarm=p.miss>.001
    c.save();c.globalAlpha=alarm?p.miss:p.ready
    const at=bench(lamp),color=alarm?'#ff7628':'#4fffc3'
    disc(c,lamp,10.8,alarm?'#ffb060':'#a7ffcc')
    c.globalCompositeOperation='screen'
    spot(c,at.x,at.y,52*k,41*k,color+'ae',color+'00')
    spot(c,target.x,target.y,75*k,30*k,color+'6a',color+'00')
    disc(c,s.hole,17,'#00000000',2.34,color)
    c.globalAlpha*=alarm?1:p.light
    spot(c,target.x,target.y,146*k,93*k,alarm?'#ff7209c9':'#7bffdbb1',color+'00')
    c.restore()
  }
  if(s.i===7)for(const [k,at] of [events.miss,events.again].entries()){
    // Each failed try leaves its mark, the second one closer to the hole.
    const seen=ease(at,at+.05,t)*(1-ease(74.4,75.4,t))
    if(seen<=0)continue
    c.save();c.globalAlpha=seen*.9
    disc(c,[s.hole[0]+s.side*tries[k],s.hole[1],dieHeight],8.6,'#00000000',2,'#e8651f');c.restore()
  }
  pin(c,p);head(c,p)
  hub(c,p.wrist,18,p.side,true,bench)
}

// The first trial opens the blue channel. Once the camera has pulled
// back, gold pulses trace the exchange of working code between stations.
function relayPaths(c:C,t:number){
  const start=events.pull-.118
  if(t<start)return
  const a=stations[7].at,b=stations[0].at
  c.save()
  c.globalCompositeOperation='screen'
  const back=ease(start,events.reveal,t)
  const signal=mix(a,b,back)
  const trace=path([[0,a,2],[0,signal,2]])
  c.globalAlpha=.59
  paint(c,trace,null,2.16,'#95fdec')
  paint(c,trace,null,7,'#358ca44a')
  for(let i=3;i>=0;i--){
    const s=stations[2*i],y=s.at
    const input=ease(y-77,y,signal)*ease(start,start+.21,t)
    const light=pulse(t,events.seat(2*i+1),.20)
    const p=bench([0,y,1]),k=p.k
    c.globalAlpha=input*(.44+.48*light)
    const branch=path([[-socket,y,2],[socket,y,2]])
    paint(c,branch,null,4.36*k,'#a9ffed')
    spot(c,p.x,p.y,49*k,34*k,'#9bffec','#3cfde51f','#3cfff400')
    oval(c,p.x,p.y,6*k,5*k,'#e6ffdb')
  }
  // Working code turns the rail gold as it passes from bench to bench.
  const [first,last]=[stations[0],stations[7]]
  if(t>first.seat){
    const front=mix(first.at,last.at,Math.min(1,(t-first.seat)/(last.seat-first.seat)))
    c.save();c.globalCompositeOperation='source-over';c.globalAlpha=.95
    const gold=path([[0,first.at,2],[0,front,2]])
    paint(c,gold,null,10,'#ff9d2f42');paint(c,gold,null,3.2,'#ffbe4a')
    for(const s of stations)if(t>s.seat){
      c.globalAlpha=.95*ease(s.seat,s.seat+.1,t)
      paint(c,path([[0,s.at,2],[s.side*socket,s.at,2]]),null,4.6*bench([0,s.at,2]).k,'#ffbe4a')
    }
    c.restore()
  }
  const p=bench([0,signal,2])
  c.globalAlpha=ease(start,start+.21,t)*(1-ease(events.reveal,events.seat(0),t))
  spot(c,p.x,p.y,88*p.k,66*p.k,'#c3fff7','#40eed549','#34facb00')
  for(const s of stations){
    const point=sharedCode(t,s)
    if(!point)continue
    const {x,y,k}=bench(point)
    c.globalAlpha=ease(s.seat,s.seat+.047,t)*(1-ease(events.seat(s.i+2)-.05,events.seat(s.i+2),t))
    spot(c,x,y,57*k,46*k,'#ffeb9c','#ffa84087','#ef632100')
    oval(c,x,y,7.8*k,6.4*k,'#fff9cf')
  }
  c.restore()
}

export function fleetFrame(w:number,h:number,t:number){
  const a=w/h,small=a<1.12
  const k=ease(events.pull,events.reveal,t)
  const center:Point=[757,415]
  const full=shot(w,h,688,313,small?Math.max(612,a*773):Math.max(1004,a*593),small?.5:.679,small?.617:.518)
  const close=shot(w,h,...center,small?Math.max(245,a*308):Math.max(349,a*216),small?.5:.678,small?.601:.536)
  const f=dolly(close,full,...center,k)
  const glide=ease(68.55,70.64,t)
  f.top-=f.width*(1-glide)*.049
  f.left+=f.width*.022*(1-glide)
  // Follow the nearest green indicator into the glass globe. The lamp
  // and the arms stay bolted to the same workbench throughout the move.
  const last=stations[7],pin=bench([last.center+17,last.at-88,8])
  const dest=shot(w,h,pin.x,pin.y,f.width*.396,small?.5:.694,small?.613:.474)
  return dolly(f,dest,pin.x,pin.y,ease(77.92,79.29,t))
}
export function fleet(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  if(low)t=t<events.pull?71.14:78.22
  const f=fleetFrame(w,h,t)
  c.save();lens(c,f)
  surround(c,a.bench,f,0,0,1000,562.5,'#0a1825','#151822')
  c.fillStyle='#0718292e';c.fillRect(f.left,f.top,f.width,bottom(f)-f.top)
  repository(c)
  relayPaths(c,t)
  for(const s of stations){
    const p=bench(s.foot)
    if(s.i===7&&t<74.44){
      const focus=1-ease(72.22,74.44,t)
      c.save();c.globalAlpha=.973*focus
      const g=c.createRadialGradient(748,445,57,755,445,128)
      g.addColorStop(0,'#0516284c');g.addColorStop(.56,'#081a29ab');g.addColorStop(1,'#061826fb')
      c.fillStyle=g;c.fillRect(f.left-1,f.top-1,f.width+2,bottom(f)-f.top+2)
      c.restore()
    }
    if(p.y+95<f.top||p.y-193>bottom(f)||p.x+252<f.left||p.x-252>f.left+f.width)continue
    station(c,t,s)
  }
  if(t>events.pull)dust(c,f,t,28)
  c.restore()
}
