import {type C,ease,mix,oval,paint,spot,tint,type as label,pulse} from '../overture/paint.ts'
import {alpha,at,edge,flecks,rand} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {enter,room,bezier,polygon} from './studio.ts'
import {folders} from './folders.ts'
import type {Shot} from './art.ts'

function review(w:number,h:number,t:number){
  const u=ease(30.85,34.66,t)
  const zoom=travel(t,[[29.1,1.45],[30.44,1.13],[32.46,1],[34.07,1.16],[36,2.67]])
  return room(w,h,578-125*u,406+119*u,675,546,zoom,.695,.529,.635)
}
export const ledger=(w:number,h:number,t:number)=>at(review(w,h,t),295,624)
export const coverTurn=[33.28,34.14] as const
export function returnCue(i:number){
  const cue=31.2+.7*i
  return {ink:29.87+.24*i,seal:30.34+.27*i,fall:cue-.117,arrive:cue+.427+.042*i}
}

// These copies are collected in a second tray. Their arc ends at the desk's
// actual vanishing angle, across the lamp from the unmarked folder 003.
export function recall(i:number,t:number){
  const {ink,seal,fall,arrive}=returnCue(i)
  const enter=ease(28.78+.24*i,30.18+.13*i,t)
  const p=ease(fall,arrive,t)
  const x=744-i*165,y=327+(i-1)**2*28
  const idle=(1-p)*enter
  const [X,Y]=bezier([x,y],[x-51,y+83],[385,435],[303-5*i,659-3*i],p)
  return {x:X+131*(1-enter),y:Y-411*(1-enter)+5*Math.cos(t*2.13+i)*idle+2*pulse(t,arrive+.016,.04),
    theta:mix((1-i)*.14+.04*Math.sin(t*1.5+i),.19-.03*i,p)+.314*(1-enter),
    slant:-.27*p+.04*idle*Math.cos(i+t*3.2),
    height:1-.79*p,
    curl:8*idle*Math.cos(t*3+i)+19*Math.sin(p*Math.PI),
    sign:ease(ink,seal,t),p,arrive}
}

function page(c:C,i:number,t:number){
  const {x,y,theta,slant,height,curl,sign,p}=recall(i,t)
  alpha(c,.23+.6*p,()=>spot(c,x+16,667-5*i,135,32,'#231517ce','#1b050000'))
  c.save();c.translate(x,y);c.rotate(theta);c.transform(1,0,slant,height,0,0)
  const xy=(u:number,v:number):[number,number]=>[u+curl*Math.cos(v*.019),v+curl*.52*Math.sin(u*.019)]
  const corners=[]
  for(let j=0;j<9;j++)corners.push(xy(-82+j*20.5,-114))
  for(let j=0;j<9;j++)corners.push(xy(82,-114+28.5*j))
  for(let j=0;j<9;j++)corners.push(xy(82-j*20.5,114))
  for(let j=0;j<9;j++)corners.push(xy(-82,114-28.5*j))
  polygon(c,corners,tint(c,-63,-85,68,129,'#efcb92','#ffefd1','#fff7df','#f6e0b9','#bb8447'),2,'#613923')
  for(let j=0;j<19;j++){
    if(j===2||j===12)continue
    const y=-90+j*9.86
    edge(c,xy(-62,y),xy((j===0||j===11)?42:33+27*rand(j*89+3*i),y),j===0?5.2:2.1,j<2?'#60321d':'#84674393')
  }
  alpha(c,sign,()=>{
    c.translate(curl*.75,2);c.rotate(-.208)
    const k=1+.29*(1-sign)
    c.scale(k,k)
    const red='#ac2f1a'
    paint(c,'M-75 -22H75V19H-75Z','#fff3d9',3,red)
    label(c,'WITHDRAWN',0,6,18.6,red,'900 Gotham','center',141)
  })
  c.restore()
}
function tray(c:C,t:number){
  const lift=ease(...coverTurn,t)
  // The cover rests open on the left, then turns around its own spine.
  // Project all parts on the same sloping desktop.
  const spine=[258,616]
  c.save()
  c.translate(spine[0],spine[1])
  c.transform(1,.19,-.32,.224,0,0)
  paint(c,'M0 0H182V250H0Z','#501b16',4,'#291b12')
  paint(c,'M4 6H177V243H4Z',null,3,'#c98942')
  c.restore()
  folders(c,t)
  for(let i=0;i<3;i++)page(c,i,t)
  polygon(c,[[178,672],[360,707],[360,712],[178,677]],'#6a241e',1.8)
  edge(c,[178,672],[360,707],2.6,'#dba65b')
  c.save()
  c.translate(spine[0],spine[1]-4)
  const angle=(1-lift)*Math.PI
  const up=Math.sin(angle),across=Math.cos(angle)
  c.transform(across,.19*across-1.12*up,-.32,.224,0,0)
  paint(c,'M0 0H182V250H0Z',tint(c,8,106,182,248,'#852e22','#ad4b30','#75211c'),2.6,'#521b17')
  paint(c,'M8 9H174V241H8Z',null,1.7,'#eec583')
  c.globalAlpha*=ease(.852,.986,lift)
  label(c,'WITHDRAWN',91,153,25,'#ffe3a0','700 Gotham','center',158)
  c.restore()
}

export const withdrawal:Shot=(c,w,h,t,a)=>{
  const f=review(w,h,t)
  enter(c,f,a.desk)
  c.fillStyle='#191a2a35';c.fillRect(-500,-500,2300,2050)
  oval(c,333,380,64,12,'#ffeba738',-.105)
  spot(c,332,399,198,182,'#fcc35f59','#ef933000')
  flecks(c,t,492,354,906,598,47)
  tray(c,t)
  c.restore()
}
