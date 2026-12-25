import {type C, paint,oval,tint,spot,ease,TAU} from '../overture/paint.ts'
import {clockwork} from './clockwork.ts'
import {cage} from './cage.ts'
import {flight} from './firefly.ts'
import {lever} from './throttle.ts'
import {type Shot} from './art.ts'
import {alpha,arc,at,edge,flecks,ink,portrait,rem,scope,set,star,zoom} from './stage.ts'
import {panes,towerScale} from './panes.ts'
import {travel} from './camera.ts'

const u=5/3
function carriage(w:number,h:number,t:number){
  const f=scope(w,h,portrait(w,h)?580:606,332,931,513,.646,.535,.597)
  const k=travel(t,[[102.44,1.49],[103.83,1.18],[105.1,1.136],[108.4,1.03],[109.13,1.06],[110.81,2.07]])
  return zoom(f,407*u,254*u,k)
}
export const needle=(w:number,h:number,t:number)=>at(carriage(w,h,t),407*u,254*u)

export function gauge(c:C,t:number,position:number){
  c.save();c.translate(407,254)
  spot(c,-7,12,78,52,'#0a080fee','#040712cb','#09071000')
  c.transform(.95,.19,-.27,.83,0,0)
  const brass=tint(c,-61,-25,55,12,'#6b3a22','#ffd07c','#fff0b5','#985324','#512d20','#d49b55')
  const black=tint(c,-49,0,47,0,'#070e15','#385056','#101923','#48474a','#161320')
  for(const y of [7,3,0])oval(c,0,y,62,62,y===3?black:brass,0,1.76,ink)
  oval(c,0,-.2,58.25,58.25,black,0,1.1,'#f6ce8c')
  oval(c,0,0,55,55,tint(c,-51,-5,56,0,'#e19e54','#825126','#e7bf77','#f4bd60'),0,1,ink)
  oval(c,0,0,50.73,50.73,tint(c,0,-50,0,55,'#967251','#ede2bc','#fff1c8','#dcbe84'),0,1.92,ink)
  for(let j=0;j<=40;j++){
    c.save();c.rotate(-2.25+j*.1125)
    edge(c,[0,-46],[0,j%5?-42:-36],j%5?.87:1.95,j>31?'#a23623':'#342726')
    c.restore()
  }
  paint(c,arc(0,0,47,47,-.29,.714),null,2.31,'#a33521')
  for(let i=0;i<4;i++){
    const a=i*TAU/4+.81
    const x=56.38*Math.cos(a),y=56.38*Math.sin(a)
    oval(c,x,y,2.11,2.11,brass,0,.58,'#311e1a')
    edge(c,[x-1,y+1],[x+1,y-1],.73,ink)
  }
  paint(c,'M-13 30L0 25L13 30M-9 32L0 29L9 32',null,.8,'#755340')
  c.save()
  c.rotate(1.575-position*2.516+.028*Math.sin(t*17)+.011*Math.sin(t*39))
  const pin='M-1.9 15L-2.1 -6L0 -42L2.1 -6L1.9 15Z'
  c.save();c.translate(1.28,1.74);paint(c,pin,'#54352281');c.restore()
  paint(c,pin,'#a63120',.82,'#4b2014')
  edge(c,[0,-37],[0,-7],.78,'#ffb55e')
  c.restore()
  oval(c,0,0,6,6,brass,0,1.62,'#372117')
  oval(c,0,0,2.3,2.3,'#593922')
  paint(c,'M-42-24Q-13-68 37-31Q18-23-42-24','#fffdef37')
  paint(c,arc(0,0,49,49,-2.99,-1.79),null,1.29,'#fff4cb9a')
  star(c,21,-54,1.5+3.6*ease(108,110,t))
  c.restore()
}

export const slow:Shot=(c,w,h,t,a)=>{
  const f=carriage(w,h,t)
  set(c,f,a.cab);c.scale(u,u)
  c.save()
  c.clip(new Path2D('M195 55Q261 62 289 165L273 171L267 177H195Z M266 71L353 37Q391 50 402 168L308 161Z M383 28L464 0H531Q560 55 564 174L560 183L429 170Z'))
  const pull=Math.max(0,t-105.17)
  const shift=(t-103)*70-39*(pull<1.3?pull*pull/2.6:pull-.65)
  for(let i=0;i<16;i++){
    const x=160+457*rem(i*.271-shift/457),y=134+16*Math.sin(i)
    spot(c,x,y,80,17,'#ffe1a84a','#ffedbe00')
  }
  spot(c,463,120,126,120,'#fff6bd73','#f9b74000')
  c.restore()
  gauge(c,t,travel(t,[[105.27,0],[105.68,.054],[106.61,.67],[107.92,1.016],[108.36,.998],[109.14,1]]))
  lever(c,t)
  flecks(c,t,401,124,486,362)
  c.restore()
}

export function gallery(w:number,h:number,t:number){
  const f=scope(w,h,697,299,902,442,.686,.527,.61)
  const y=travel(t,[[109.17,289],[110.63,268],[111.76,251],[114.91,160],[117.48,117]])
  const k=travel(t,[[109.12,2.52],[110.76,1.85],[112.18,1.49],[114.49,1.025],[115.67,1.137],[117.46,2.79]])
  return zoom(f,417*u,294,k,0,(179-y)*u*w/f.width*k)
}
export const dome=(w:number,h:number,t:number)=>at(gallery(w,h,t),417*u,52*u)
export const firstPane=(w:number,h:number,t:number)=>{
  const {mid,light}=panes[0]
  return at(gallery(w,h,t),(1150+mid)*towerScale,(100+light)*towerScale)
}
export const rising:Shot=(c,w,h,t,a)=>{
  const f=gallery(w,h,t)
  set(c,f,a.tower)
  c.save();c.scale(towerScale,towerScale);c.translate(1150,100)
  for(const [j,{on,glass,top,y,width,sill,mid,light}] of panes.entries()){
    if(t<on-.04)break
    const strength=ease(on-.04,on+.24,t)
    const path=new Path2D(glass)
    const height=sill-y
    c.save()
    c.globalAlpha*=strength*(.94+.031*Math.sin(t*4+j))
    c.globalCompositeOperation='screen'
    // A little bounced light on brass, with the bright part of the
    // reflection confined to the recess, behind the balcony.
    spot(c,mid,light,width*1.43,height*.81,'#fbac4d50','#fda23a22','#fa872400')
    c.clip(path)
    paint(c,path,tint(c,top,y,mid,sill,'#78340f','#e98a30','#ffc361','#ec9133','#813410'))
    spot(c,mid,light,width*.74,height*.6,'#fff5aaf8','#ffbb6568','#ffb32100')
    // Keep the shadow cast by the recess along the jambs and crown.
    c.globalCompositeOperation='source-over'
    paint(c,path,null,Math.min(width*.19,5),'#71340d5a')
    c.globalCompositeOperation='screen'
    const flare=Math.exp(-5*Math.max(t-on,0))
    if(flare>.016)star(c,mid,light,flare*width*.52,.11)
    c.restore()
  }
  c.restore();c.scale(u,u)
  alpha(c,ease(114.34,115.24,t),()=>{
    c.globalCompositeOperation='lighter'
    spot(c,412,46,77,93,'#fbc666a1','#ee903328','#f5841400')
    star(c,411,40,5+1.56*Math.sin(t*3))
  })
  flecks(c,t,425,147,281,298,98)
  c.restore()
}

function compartment(w:number,h:number,t:number){
  const pan=travel(t,[[119.79,0],[120.24,.055],[120.65,.26],[121.08,.62],[121.42,.904],[121.91,1],[122.78,1.073],[124.4,1.089]])
  const push=ease(121.43,123.17,t)
  const f=scope(w,h,600+172*pan,277-24*pan+21*push,867,456,.68-.17*push,.5,.608-.15*push)
  const k=travel(t,[[115.81,1.72],[117.43,1.06],[119.63,1.19],[120.65,1.255],[121.27,1.146],[121.83,1.38],[122.32,2.31],[122.7,3.63],[123.12,5.72],[123.66,8.43],[124.76,12]])
  return zoom(f,627+173*pan-21*push,275-4*push,k)
}
export function firefly(w:number,h:number,t:number){
  const {x,y}=flight(t)
  return at(compartment(w,h,t),x*u,y*u)
}
export const loop=(w:number,h:number,t:number)=>at(compartment(w,h,t),358*u,42*u)
export const escape:Shot=(c,w,h,t,a)=>{
  const f=compartment(w,h,t)
  const bug=flight(t),{x,y}=bug
  set(c,f,a.cage);c.scale(u,u)
  const near=bug.world([-22,0,0])[2]>0||t>121
  const courier=()=>{
    const bloom=(1-ease(120.12,120.71,t))*.44
    alpha(c,bloom,()=>spot(c,x,243,60,14,'#ecad508c','#eeab4400'))
    clockwork(c,bug,t)
  }
  cage(c,a.cage,t,near?undefined:courier)
  if(near)courier()
  const p=ease(121.96,122.72,t)
  if(p>0){
    c.save();c.globalCompositeOperation='lighter'
    spot(c,x,y,52*p,52*p,'#ffe89892','#feb91300')
    star(c,x,y,(4+2*Math.sin(t*2))*p)
    c.restore()
  }
  flecks(c,t,379,179,392,342,36)
  c.restore()
}
