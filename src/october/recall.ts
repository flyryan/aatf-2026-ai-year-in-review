import {type C,ease,mix,oval,paint,spot,tint,type as label,pulse} from '../overture/paint.ts'
import {alpha,at,edge,flecks,rand} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {enter,room,bezier,polygon} from './studio.ts'
import {folders} from './folders.ts'
import type {Shot} from './art.ts'

export function review(w:number,h:number,t:number){
  const u=ease(103.47,106.78,t)
  const zoom=travel(t,[[97.06,1.83],[99.52,1.394],[101.43,1],[103.88,.992],[105.67,1.26],[106.22,1.421],[107.94,2.41]])
  return room(w,h,578-154*u,365+247*u,675,546,zoom,.695,.529,.635)
}
export const ledger=(w:number,h:number,t:number)=>at(review(w,h,t),295,624)
export const strike=[99.13,99.57] as const
export const revise=[99.58,99.94] as const
export const coverTurn=[104.79,105.75] as const
export function returnCue(i:number){
  const fall=102.06+.911*i,seal=100.91+.53*i
  return {ink:seal-.203,seal,fall,arrive:fall+.74}
}

// Separate the incorrect premise from both dependent papers. The first
// paper comes straight down from the axis. Its neighbours unfurl behind it.
// Each returns to the red cover, opposite the unmarked group 003.
export function recall(i:number,t:number){
  const {ink,seal,fall,arrive}=returnCue(i)
  const enter=ease(97.48,98.77,t)
  const spread=ease(99.64,100.87+.12*i,t)
  const p=ease(fall,arrive,t)
  const x=577+spread*[0,-188,188][i],y=348+spread*[-46,17,17][i]
  const idle=(1-p)*enter
  const [X,Y]=bezier([x,y],[x-51,y+83],[385,435],[303-5*i,659-3*i],p)
  return {x:X+51*(1-enter),y:Y-411*(1-enter)+5*Math.cos(t*2.13+i)*idle+2*pulse(t,arrive+.016,.04),
    theta:mix([-.025,-.151,.151][i]*spread+.031*Math.sin(t*1.5+i),.19-.03*i,p)+.314*(1-enter),
    slant:-.27*p+.04*idle*Math.cos(i+t*3.2),
    height:1-.79*p,scale:i===0?1+.56*(1-spread):.87+.13*spread,
    curl:6*idle*Math.cos(t*3+i)+19*Math.sin(p*Math.PI),
    sign:ease(ink,seal,t),p,arrive,spread}
}

const red='#ac2f1a'
// The group's withdrawal notice identifies a +1 that should read −1.
function correction(c:C,t:number,sign:number){
  const stroke=ease(...strike,t),right=ease(...revise,t)
  const x=-32*ease(98.88,99.52,t)
  alpha(c,1-sign,()=>{
    label(c,'+1',x,14,45,'#37292b','700 Jet','center')
    if(stroke>0)edge(c,[x-27,18],[x-27+54*stroke,18-38*stroke],3.9,red)
    alpha(c,right,()=>{
      c.translate(33,0);c.rotate(-.125)
      label(c,'−1',0,14,45,red,'700 Jet','center')
    })
  })
}

function page(c:C,i:number,t:number){
  const {x,y,theta,slant,height,scale,curl,sign,p}=recall(i,t)
  const stamp=pulse(t,returnCue(i).seal,.08)
  const k=scale*(1-.037*stamp)
  alpha(c,.23+.6*p,()=>spot(c,x+16,667-5*i,135,32,'#231517ce','#1b050000'))
  c.save();c.translate(x,y);c.rotate(theta);c.transform(k,0,slant,height*k,0,0)
  const xy=(u:number,v:number):[number,number]=>[u+curl*Math.cos(v*.019),v+curl*.52*Math.sin(u*.019)]
  const corners=[]
  for(let j=0;j<9;j++)corners.push(xy(-82+j*20.5,-114))
  for(let j=0;j<9;j++)corners.push(xy(82,-114+28.5*j))
  for(let j=0;j<9;j++)corners.push(xy(82-j*20.5,114))
  for(let j=0;j<9;j++)corners.push(xy(-82,114-28.5*j))
  polygon(c,corners,tint(c,-63,-85,68,129,'#efcb92','#ffefd1','#fff7df','#f6e0b9','#bb8447'),1.6,'#613923')
  edge(c,xy(-66,-98),xy(66,-98),1.1,'#a76c37')
  edge(c,xy(-66,-70),xy(66,-70),1.1,'#a76c37')
  label(c,'032',0,-76,19,'#773c27','700 Jet','center')
  for(let j=3;j<19;j++){
    if(!i&&j>=6&&j<13)continue
    const y=-90+j*9.86
    edge(c,xy(-62,y),xy((j===3||j===12)?42:33+27*rand(j*89+3*i),y),j===3?4.1:2.1,'#84674393')
  }
  if(!i)correction(c,t,sign)
  alpha(c,sign,()=>{
    c.translate(curl*.75,2);c.rotate(-.208)
    const k=1+.29*(1-sign)
    c.scale(k,k)
    paint(c,'M-75 -22H75V19H-75Z','#fff3d9',3,red)
    paint(c,'M-70 -17H70V14H-70Z',null,.76,red)
    label(c,'WITHDRAWN',0,5,17.66,red,'900 Gotham','center',133)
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
  const order=[0,1,2].sort((i,j)=>{
    const layer=(n:number)=>1-.04*n-recall(n,t).p*(1.05-.091*n)
    return layer(i)-layer(j)
  })
  for(const i of order)page(c,i,t)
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
  edge(c,[17,72],[165,72],3,'#dda856')
  label(c,'032',91,64,45,'#edbe75','700 Jet','center')
  label(c,'WITHDRAWN',91,149,48,'#fff0c5','900 Gotham','center',154)
  edge(c,[17,182],[165,182],3,'#dda856')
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
