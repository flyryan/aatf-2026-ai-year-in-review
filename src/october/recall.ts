import {type C,type Point,TAU,ease,mix,oval,paint,spot,tint,type as label,pulse} from '../overture/paint.ts'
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
  // The rubber hides the mark while it presses. Ink shows as it lifts.
  return {ink:seal-.015,seal,fall,arrive:fall+.74}
}

// The red folder lies on the desk with its spine at the left. One step across
// it and one step towards us follow the perspective of the painted desk.
export const folder={spine:[258,616],right:[1,.19],near:[-.32,.224],width:182,depth:250,thick:4} as const
const lying=([x,y]:Point):Point=>[folder.right[0]*x+folder.near[0]*y,folder.right[1]*x+folder.near[1]*y]
// The pages end inside it, on the plane of the folder: the middle of each sheet
// and how far it is turned on the pile. The cover has to hide all of them.
const rests=([[90,125,.006],[92,127,-.01],[91,130,.008]] as const).map(([u,v,turn],i)=>{
  const [x,y]=lying([u,v]),cos=Math.cos(turn),sin=Math.sin(turn)
  const [a,b]=lying([cos,sin]),[d,e]=lying([-sin,cos])
  const scale=Math.hypot(a,b)
  return {x:folder.spine[0]+x,y:folder.spine[1]+y-1-i,theta:Math.atan2(b,a),scale,
    slant:(a*d+b*e)/scale,height:(a*e-b*d)/scale/scale}
})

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
  const lie=rests[i]
  const [X,Y]=bezier([x,y],[x-51,y+83],[385,435],[lie.x,lie.y],p)
  return {x:X+51*(1-enter),y:Y-411*(1-enter)+5*Math.cos(t*2.13+i)*idle+2*pulse(t,arrive+.016,.04),
    theta:mix([-.025,-.151,.151][i]*spread+.031*Math.sin(t*1.5+i),lie.theta,p)+.314*(1-enter),
    slant:lie.slant*p+.04*idle*Math.cos(i+t*3.2),
    height:mix(1,lie.height,p),scale:(i===0?1+.56*(1-spread):.87+.13*spread)*mix(1,lie.scale,p),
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
    paint(c,'M-75 -22H75V19H-75Z','#fff3d9',3,red)
    paint(c,'M-70 -17H70V14H-70Z',null,.76,red)
    label(c,'WITHDRAWN',0,5,17.66,red,'900 Gotham','center',133)
  })
  c.restore()
}
// One hand stamp visits the three pages. Its face meets the paper at the
// cue the press sound uses, rests for a moment, then lifts towards the lens.
const rest=.055,tilt=-.208
function face(i:number,t:number){
  const {x,y,theta,slant,scale,curl}=recall(i,t)
  const u=scale*curl*.75,v=scale*2
  return {x:x+(u+slant*v)*Math.cos(theta)-v*Math.sin(theta),y:y+(u+slant*v)*Math.sin(theta)+v*Math.cos(theta),
    angle:theta+tilt,scale}
}
export function handStamp(t:number){
  const seals=[0,1,2].map(i=>returnCue(i).seal)
  const [first,,last]=seals
  if(t<first-.62||t>last+.66)return
  const away={x:1010,y:40,angle:.34,scale:1.05}
  const go=(a:typeof away,b:typeof away,u:number,lift:number)=>({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u),
    angle:mix(a.angle,b.angle,u),scale:mix(a.scale,b.scale,u),lift})
  if(t<first){
    const u=ease(first-.62,first-.12,t)
    return go(away,face(0,t),u,1.5-1.5*ease(first-.47,first,t)**1.6)
  }
  const i=seals.findLastIndex(s=>t>=s),from=seals[i]+rest
  if(t<=from)return {...face(i,t),lift:0}
  if(i===2){
    const u=ease(from+.05,last+.66,t)
    return go(face(2,t),away,u,1.5*ease(from,last+.55,t)**.8)
  }
  const to=seals[i+1],p=(t-from)/(to-from)
  return go(face(i,t),face(i+1,t),ease(.14,.86,p),.62*Math.sin(Math.PI*p)**.8)
}
function pressStamp(c:C,t:number){
  const q=handStamp(t)
  if(!q)return
  const {x,y,angle,scale,lift}=q
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale)
  alpha(c,1-.42*Math.min(1,lift),()=>
    spot(c,15+66*lift,19+58*lift,106+38*lift,48+34*lift,'#200f0ac7','#2a120a70','#2a120a00'))
  c.translate(34*lift,-58*lift);c.scale(1+.52*lift,1+.52*lift)
  // Rubber and brass below, then the wooden mount and its turned handle.
  paint(c,'M-85 -30H85V31H-85Z','#54211b',1.8,'#21110f')
  paint(c,'M-86 -33H86V25H-86Z',tint(c,-86,0,86,0,'#7e5526','#f2c777','#a06a2c','#e3ad5b','#6d451e'),1.6,'#2c1a12')
  const wood=paint(c,'M-82 -37Q-88 -37 -88 -31V15Q-88 21 -82 21H82Q88 21 88 15V-31Q88 -37 82 -37Z',
    tint(c,-70,-37,60,25,'#b5603a','#8f3f28','#74301f','#57221a'),2.2,'#26130f')
  c.save();c.clip(wood)
  for(let i=0;i<7;i++){
    const v=-34+i*8.6
    paint(c,'M-88 '+v+'Q-30 '+(v+5*Math.sin(i*2))+' 8 '+(v+1)+'T88 '+(v+3*Math.cos(i)),null,1.1,i%2?'#3f1a1666':'#e2946055')
  }
  c.restore()
  paint(c,'M-81 -34H81',null,1.9,'#ffcf9294')
  oval(c,5,1,38,33,'#220f0c7a')
  const turned=(r:number,dy:number,...colors:string[])=>oval(c,0,dy,r,r*.93,tint(c,-r,dy-r,r,dy+r,...colors),0,1.9,'#26130f')
  turned(31,-7,'#e9b665','#8b5a25','#e0a951','#5f3a1a')
  turned(27,-13,'#a94f30','#7b321f','#481b17')
  turned(24.5,-20,'#e27a4c','#ad452c','#7a291f','#4d1a18')
  c.save();c.translate(-8,-30);c.rotate(-.5)
  oval(c,0,0,9.6,4.6,'#ffd9a6b8');c.restore()
  c.beginPath();c.ellipse(0,-20,17,15.6,0,.2*TAU,.52*TAU);c.lineWidth=1.5;c.strokeStyle='#ffb98259';c.stroke()
  c.restore()
}
function tray(c:C,t:number){
  const lift=ease(...coverTurn,t)
  // The cover rests open on the left, then turns around its own spine.
  // Project all parts on the same sloping desktop.
  const {spine,right,near,thick}=folder
  c.save()
  c.translate(spine[0],spine[1])
  c.transform(...right,...near,0,0)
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
  c.translate(spine[0],spine[1]-thick)
  const angle=(1-lift)*Math.PI
  const up=Math.sin(angle),across=Math.cos(angle)
  c.transform(across,right[1]*across-1.12*up,...near,0,0)
  paint(c,'M0 0H182V250H0Z',tint(c,8,106,182,248,'#852e22','#ad4b30','#75211c'),2.6,'#521b17')
  paint(c,'M8 9H174V241H8Z',null,1.7,'#eec583')
  c.globalAlpha*=ease(.852,.986,lift)
  edge(c,[17,72],[165,72],3,'#dda856')
  label(c,'032',91,64,45,'#edbe75','700 Jet','center')
  label(c,'WITHDRAWN',91,149,48,'#fff0c5','900 Gotham','center',154)
  edge(c,[17,182],[165,182],3,'#dda856')
  c.restore()
  pressStamp(c,t)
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
