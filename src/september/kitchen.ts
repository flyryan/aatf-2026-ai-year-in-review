import {type C,type Point,tint,ease,mix,spot,oval,paint,pulse} from '../overture/paint.ts'
import {box} from '../august/stage.ts'
import {grocer} from './grocer.ts'
import type {Art,Shot} from './art.ts'
import {room,unit} from './watch.ts'
import {alpha,edge,set,at,flecks,source} from './stage.ts'
import {axis,bin,lidView,location,scale,stand,retrieve,impact} from './reach.ts'

type Move=ReturnType<typeof retrieve>
const ink='#251d20',bronze='#613d28'
function joint(c:C,x:number,y:number,r:number,lamp=false){
  c.save();c.translate(x,y);c.scale(r,r)
  oval(c,0,0,1,1,tint(c,-1,0,1,0,'#141529','#666775','#34354b','#959499'),0,.114,ink)
  oval(c,-.115,.069,.697,.77,tint(c,0,-.71,0,.75,'#b2bdc5','#666c7b','#4c494f'),0,.08,ink)
  oval(c,-.147,.089,.434,.548,'#3a3e4e',0,.08,ink)
  oval(c,-.147,.099,.26,.37,lamp?'#8edbea':'#85828a',0,.069,'#1b2230')
  if(lamp)spot(c,-.14,.05,.75,.72,'#40e5ff56','#0095d300')
  c.restore()
}

const baseMask=new Path2D('M110 363Q278 356 337 374L373 404L376 485L389 511L426 575V920H0V401Z')
const torsoMask=new Path2D('M0 0H600V565L382 539L368 459L365 406Q324 446 300 403L256 368H0Z')
const headMask=new Path2D('M211 148V0H515V195L325 190L308 182L292 158L282 144Z')
function android(c:C,a:Art,t:number,p:Move){
  const art=source(a.android)
  function part(mask:Path2D){
    c.save();c.clip(mask);c.drawImage(art,0,0,600,900);c.restore()
  }
  c.save();c.translate(...location);c.scale(scale,scale)
  spot(c,237,832,225,73,'#6f4118eb','#61381b58','#672c0e00')
  spot(c,372,803,103,24,'#2f1723dc','#39211600')
  spot(c,242,843,118,19,'#2f1723ed','#39211600')
  // Pelvis and feet stay put. The rib cage leans from a dark waist
  // bearing and the head follows the carton on a second pivot.
  oval(c,299,389,53,47,'#2f303e',0,3.7,ink)
  c.save()
  c.translate(...axis);c.rotate(p.lean);c.translate(-axis[0],-axis[1])
  c.save();c.clip(torsoMask)
  const body=new Path2D('M0 0H610V909H0Z')
  body.addPath(headMask);c.clip(body,'evenodd')
  c.drawImage(art,0,0,600,900)
  c.restore()
  oval(c,304,170,26,28,tint(c,273,170,328,170,'#13121e','#454052','#262130'))
  c.save();c.translate(299,163);c.rotate(p.pitch);c.translate(-299,-163)
  part(headMask)
  c.globalCompositeOperation='screen'
  const shine=.41+.32*pulse(t,170,.22)+.47*pulse(t,172.11,.22)
  c.globalAlpha*=shine
  spot(c,335,132,28,29,'#5ae8ff','#40aff000')
  spot(c,359,136,17,24,'#51d9ff','#40aff000')
  c.restore();c.restore()
  part(baseMask)
  c.restore()
}

function shell(c:C,a:Point,b:Point,thick:number,fore=false){
  const dx=b[0]-a[0],dy=b[1]-a[1],h=Math.hypot(dx,dy)
  c.save();c.translate(...a);c.rotate(Math.atan2(dy,dx)-Math.PI*.5)
  const w=thick
  box(c,-w*.53,-1,w*1.06,h+3,1.4,tint(c,-w*.5,0,w*.5,0,'#2e2f40','#b8b7b5','#4f4c5a','#191722'),.99,ink)
  const d=h-6
  const path=new Path2D()
  path.moveTo(-w,9);path.quadraticCurveTo(-w*.4,4,w,6)
  path.bezierCurveTo(w*1.14,h*.32,w*.86,d*.84,w*.73,d)
  path.quadraticCurveTo(0,d+2,-w*.677,d-1)
  path.bezierCurveTo(-w*.84,d*.72,-w*1.11,h*.41,-w,9)
  path.closePath()
  const tones=['#525162','#9395af','#d0c9c8','#f3e7d3','#fff9df','#d19e64']
  if(fore)tones.reverse()
  paint(c,path,tint(c,-w,0,w,1,...tones),1.12,ink)
  paint(c,'M'+(-w*.91)+' 15Q0 12 '+(w*.97)+' 14',null,.57,'#664a41')
  const s=fore?1:-1
  edge(c,[s*w*.48,18],[s*w*.42,d-4],.39,'#796568')
  edge(c,[s*w*.35,18],[s*w*.27,d-5],.44,'#fff7da')
  c.restore()
}

function grip(c:C,p:Move,front:boolean){
  c.save();c.translate(...p.wrist);c.rotate(p.roll)
  const d=1-p.hold
  if(!front){
    // Thumb stays behind the carton.
    paint(c,'M4 2Q4-9 10-12L22-12',null,5.92,ink)
    paint(c,'M4 2Q4-9 10-12L22-12',null,4.4,'#99959d')
  }else{
    joint(c,0,0,5.56)
    paint(c,'M0-4Q4-10 13-8L14 7Q4 9 0 5Z',tint(c,0,-8,0,8,'#fff8df','#d0c3b2','#666574'),.89,ink)
    for(let i=0;i<3;i++){
      const drop=i*5.27-5,dy=d*(i-1)*2.8
      const end=mix(22.67-i*1.61,12+d*(1.06-i),d)
      const mid=16+2*p.hold-i*.78
      const finger=new Path2D()
      finger.moveTo(10,drop)
      finger.lineTo(mid,drop-.41+dy)
      finger.lineTo(end,drop+.54*d+dy+(1-d)*.79)
      paint(c,finger,null,4.85,ink)
      paint(c,finger,null,3.26,tint(c,0,drop-1,0,drop+3,'#fff4d9','#b6b4c1','#727181'))
      oval(c,mid,drop-.41+dy,1.28,1.52,'#787782',0,.53,ink)
    }
  }
  c.restore()
}
function milk(c:C,p:Move){
  if(p.fall===1)return
  c.save();c.translate(...p.carton);c.rotate(p.angle)
  paint(c,'M-11-12L4-13L11-10V18L-3 19L-11 16Z',tint(c,-12,0,12,0,'#d09963','#f7d698','#fffcde'),.84,ink)
  paint(c,'M-11-11L-4-9V19L-11 16Z','#a66c47',.6,ink)
  paint(c,'M-11-12L-8-20L6-21L11-10L-4-9Z','#b8442e',.94,ink)
  paint(c,'M-11-12L-8-20L-4-9Z','#772b1a',.53,ink)
  paint(c,'M-8-20V-23L6-24V-21Z','#f0daab',.77,ink)
  paint(c,'M-3 12L11 11V16L-3 17Z','#b23123')
  oval(c,4,3.4,4.2,5.1,'#ce4430')
  paint(c,'M4-.2Q9 7 4 7Q-.5 7 4-.2','#fff6d2')
  c.restore()
}
function reach(c:C,p:Move){
  shell(c,p.shoulder,p.elbow,10.06)
  joint(c,...p.shoulder,11.1,true)
  shell(c,p.elbow,p.wrist,8.99,true)
  joint(c,...p.elbow,8.81)
  grip(c,p,false)
  alpha(c,ease(201,235,p.carton[1]),()=>spot(c,p.carton[0],bin[1],19,6,'#040509d7','#141d2600'))
  milk(c,p)
  grip(c,p,true)
}

function sideTable(c:C,t:number){
  c.save();c.translate(...stand)
  spot(c,1,71,56,19,'#57301ebc','#562e1c00')
  for(const x of [-17,15]){
    box(c,x-4,1,8,73,1,tint(c,x-4,0,x+4,0,'#72472d','#cb8642','#874720'),1.06,bronze)
    spot(c,x,74,13,3.2,'#3d2019ac','#5f310000')
  }
  box(c,-19,52,35,5,1.2,'#986236',.82,bronze)
  oval(c,0,6,25.6,8.8,'#915328',0,1,bronze)
  oval(c,0,0,26,9,tint(c,-27,2,20,1,'#b07033','#e0ac68','#ffdf97'),0,1,bronze)
  alpha(c,1-ease(170.14,170.47,t),()=>spot(c,-2,0,21,7,'#371c13df','#9e5d2700'))
  c.restore()
}

function binBase(c:C){
  c.save();c.translate(...bin)
  spot(c,-12,69,65,21,'#562715b7','#50281454','#8e512100')
  spot(c,0,75,45,9,'#371913d8','#30100002')
  oval(c,0,0,23,8.42,tint(c,-1,-8,1,8,'#10151b','#19211f','#4b453a'),0,2,'#22443b')
  c.restore()
}

function cover(c:C,p:Move){
  const {angle,depth,cap}=lidView(p.lid)
  c.save()
  c.translate(...bin);c.translate(22,0);c.rotate(angle);c.translate(-22,0)
  const curve=Math.abs(depth)
  const shell=tint(c,-24,0,24,0,'#173e39','#538873','#9eccac','#b3dec2','#72ab94','#37665b','#183d38')
  const pull=()=>{
    paint(c,'M-5 -8V-10Q-5-12-3-12H3Q5-12 5-10V-8',null,3.2,ink)
    paint(c,'M-5 -8V-10Q-5-12-3-12H3Q5-12 5-10V-8',null,1.68,'#e2b46b')
  }
  if(depth<=0)pull()
  // Only the front half of either rim can be seen past the metal skirt.
  const band=new Path2D()
  band.ellipse(0,-8,24,curve,0,Math.PI,0,true)
  band.lineTo(24,0)
  band.ellipse(0,0,24,curve,0,0,Math.PI)
  band.closePath()
  paint(c,band,shell,1.07,ink)
  const trim=new Path2D()
  trim.ellipse(0,-1.55,23.75,curve,0,.056,Math.PI-.056)
  paint(c,trim,null,.85,'#ffe5a7')
  // Keep a solid outer cap as it turns. The recessed gasket sits on
  // the opposite face and comes into view only after the rim turns.
  if(depth>0){
    oval(c,0,cap,24,curve,tint(c,-16,-16,22,0,'#6d9a87','#c5e6c6','#86baa3','#38685d'),0,1,ink)
    oval(c,0,cap,20,curve*.74,'#a9d3b73d',0,.54,'#407863')
    oval(c,0,-8,7.5,depth/6,'#2c493fa1')
    pull()
  }else if(depth<0){
    oval(c,0,cap,24,curve,'#284a43',0,1.1,ink)
    oval(c,0,cap,21,curve*.88,'#213b36',0,.89,'#0e2524')
    oval(c,0,cap,18,curve*.72,'#386759',0,.55,'#5cb295')
  }
  c.restore()
}

function binFront(c:C,t:number,p:Move){
  c.save();c.translate(...bin)
  const weight=pulse(t,impact,.058)+.5*pulse(t,173.404,.058)
  c.translate(0,71);c.scale(1+.012*weight,1-.024*weight);c.translate(0,-71)
  paint(c,'M-24 0C-20 12 17 12 24 0L21 66C20 78-19 78-21 66Z',
    tint(c,-24,0,23,1,'#20463e','#558576','#7cb59d','#aadabe','#639a80','#386e62'),1.2,ink)
  paint(c,'M-23 1C-18 11 18 11 23 1M-21 65C-17 73 16 73 21 65',null,1.37,'#e3e2bc')
  paint(c,'M-22 3C-18 13 18 13 22 3M-21 67C-17 76 17 76 21 67',null,1.01,'#224137')
  paint(c,'M6 14L6 63',null,1.66,'#dbf3cf81')
  box(c,-7,12,14,5.4,2.5,'#163d39',1.1,'#21261e')
  oval(c,-3,14.6,1.68,1.43,p.lid?'#a7ffdb':'#ffe2a4')
  c.restore()
  cover(c,p)
  joint(c,bin[0]+22,bin[1],3.6)
}

export const target=(w:number,h:number,t:number)=>at(room(w,h,t),314*unit,188*unit)
export const lid=(w:number,h:number,t:number)=>at(room(w,h,t),bin[0]*unit,bin[1]*unit)

export const tidy:Shot=(c,w,h,t,a)=>{
  const p=retrieve(t),f=room(w,h,t)
  set(c,f,a.kitchen);c.scale(unit,unit)
  flecks(c,t,345,145,312,285,64,.71)
  android(c,a,t,p)
  sideTable(c,t)
  grocer(c,t,a.grocer)
  binBase(c)
  reach(c,p)
  binFront(c,t,p)
  c.restore()
}
