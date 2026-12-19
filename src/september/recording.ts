import {type C,TAU,oval,spot,tint,ease,mix,paint,windowed} from '../overture/paint.ts'
import {type Shot} from './art.ts'
import {scope,zoom,at,set,layer,alpha,arc,edge,flecks,ink,rem} from './stage.ts'
import {at as marks} from './timing.ts'
import levels from '../../art/september/meter.json' with {type:'json'}

const golden='#ffe6a1'
function spool(c:C,x:number,r:number,angle:number){
  c.save();c.translate(x,187)
  oval(c,0,1,82,82,'#231f25b8',0,2.4,'#302114')
  oval(c,0,0,r,r,tint(c,-r,0,r,0,'#190f0c','#8a5034','#2f1815'),0,2,'#251810')
  for(let i=31;i<r-1;i+=3)oval(c,0,0,i,i,'transparent',0,1.06,'#190d0b94')
  const metal=tint(c,-68,-57,59,75,'#a75f29','#fff4b9','#a5602b','#f8d681','#9f5827')
  c.rotate(angle)
  const plate=new Path2D()
  plate.arc(0,0,81,0,TAU)
  for(let i=0;i<3;i++){
    const a=TAU*i/3
    plate.moveTo(62*Math.cos(a-.648),62*Math.sin(a-.648))
    plate.arc(0,0,62,a-.648,a+.648)
    plate.arc(0,0,33,a+.39,a-.39,true)
    plate.closePath()
  }
  c.fillStyle=metal
  c.fill(plate,'evenodd')
  paint(c,plate,null,1.91,'#432513')
  for(let i=0;i<3;i++){
    c.rotate(TAU/3)
    oval(c,45,0,4,4,'#513b33',0,1.41,golden)
    paint(c,arc(0,0,76,76,.36,1.59),null,1.78,'#f8e0ab')
    edge(c,[21,0],[27,0],1.72,'#764b27')
  }
  oval(c,0,0,20,20,tint(c,-13,-18,11,18,'#d5a261','#4d331e','#211815'),0,2.2,ink)
  oval(c,0,0,10,10,metal,0,2.5,'#1d1114')
  edge(c,[-4,-5],[4,5],2.56,'#321b12')
  c.restore()
}
function vu(c:C,x:number,j:number,t:number){
  const p=Math.min(levels.length-1.01,Math.max(0,t*30))
  const i=Math.floor(p)
  const power=mix(levels[i][j],levels[i+1][j],p-i)/100
  c.save();c.translate(x,327)
  c.clip(new Path2D('M-26 -27H26V0H-26Z'))
  c.fillStyle=tint(c,0,-28,0,1,'#dea161','#fff8c7','#ffdfa1')
  c.fillRect(-26,-27,52,27)
  paint(c,arc(0,7.5,26,26,-2.44,-.72),null,1.2,'#605135')
  paint(c,arc(0,7.5,26,26,-1.12,-.72),null,1.8,'#c14d24')
  c.translate(0,7.5);c.rotate(-.9)
  for(let n=0;n<13;n++){
    edge(c,[0,-27],[0,n%3?-29:-30.5],1.17,n>9?'#bd401e':'#614339')
    c.rotate(.15)
  }
  c.rotate(-1.95+1.67*power)
  edge(c,[0,0],[0,-29.6],1.53,'#4a251c')
  c.restore()
}
function deck(c:C,t:number,im:HTMLImageElement){
  c.save();c.translate(518,493);c.scale(.625,.625);c.translate(-300,-425)
  spot(c,309,428,264,36,'#1d1011f5','#331819c8','#4a231300')
  layer(c,im,0,0,600,0,0)
  const d=Math.max(0,t-.51)
  const traveled=337*(d-.26*(1-Math.exp(-d/.26)))
  // Equal tape speed at each hub. As the take-up radius grows the
  // angular speed falls. The two runs stay tangent to their tape packs.
  const l=Math.sqrt(70**2-traveled*.69),r=Math.sqrt(46**2+traveled*.69)
  for(const [x,z,p,side] of [[207,l,228,-1],[393,r,371,1]]){
    const reach=Math.hypot(p-x,111)
    const theta=Math.atan2(111,p-x)-side*Math.acos((z-8)/reach)
    edge(c,[x+z*Math.cos(theta),187+z*Math.sin(theta)],[p+8*Math.cos(theta),298+8*Math.sin(theta)],4.2,'#2f1611')
    paint(c,arc(p,298,8,8,Math.min(theta,1.57),Math.max(theta,1.57)),null,3.98,'#20191a')
  }
  edge(c,[228,306],[371,306],4.2,'#251714')
  spool(c,207,l,.67-2*traveled/(70+l));spool(c,393,r,1.24-2*traveled/(46+r))
  vu(c,166,0,t);vu(c,433,1,t)
  alpha(c,ease(.47,.58,t),()=>{
    c.globalCompositeOperation='screen'
    spot(c,378,391,28,26,'#ffbb59ec','#f352176d','#ff400000')
  })
  c.restore()
}

// The drawing is registered in a 600-square. The earpads move with the
// skull and the tail moves behind the shoulders. The far edge of the desk
// occludes the lower edge of the character.
const head=new Path2D('M90 4H479V284L410 302Q395 334 351 345Q273 394 237 382L202 353L94 338Z')
const collar=new Path2D('M135 358L200 350L251 373L399 334L427 312L473 329L442 415L448 600H130Z')
const tail=new Path2D('M431 321Q438 293 514 252L595 268V602H413L426 450L401 385L438 381L406 353Z')
function listener(c:C,t:number,im:HTMLImageElement){
  c.save()
  c.clip(new Path2D('M400 0H1046V445L759 390L398 435Z'))
  c.translate(785,398)
  c.scale(.793,.793)
  c.translate(-290,-520)
  const phase=t*TAU*1.2
  const bow=.037*Math.sin(phase-.46)-.053*ease(1.42,3.52,t)+.022*Math.sin(t*2.68)
  const breath=3.26*Math.sin(2.54*t)
  const dx=Math.sin(t*2.01)*4.81,dy=breath+4.34*Math.sin(phase+.34)
  function mask(p:Path2D){
    c.save();c.clip(p);layer(c,im,0,0,600,0,0);c.restore()
  }
  c.save();c.translate(423,523);c.rotate(.067*Math.sin(t*3.46));c.translate(-423,-523)
  mask(tail);c.restore()
  c.translate(288,524);c.rotate(.017*Math.sin(t*2.36));c.translate(-288,-524+breath)
  mask(collar)
  paint(c,'M216 351Q262 399 363 348L361 309H238Z','#2d2021',2.45,'#1e1517')
  c.save();c.translate(293+dx,321+dy)
  c.rotate(bow);c.translate(-293,-321);mask(head)
  const blink=windowed(t,1.48,1.536,1.574,1.664)+windowed(t,3.74,3.86,4.26,4.42)
  if(blink>.001){
    // Close in the contour of each eye, below the eyebrow. Carry the
    // lash down with the lid and lift the outer corner into the smile.
    for(const [x,y,rx,ry] of [[207,257,19,33],[302,254,34,37]]){
      const near=rx>20
      c.save();c.translate(x,y);c.rotate(near?-.123:-.064)
      const outline=new Path2D(near?
        'M-32 25Q-34 -34 -3 -35Q18 -35 32 -22L37 -21L31 -11Q32 5 20 27Q-4 32 -21 35Z':
        'M-19 -23L-13 -22Q-7 -37 4 -29Q22 -20 21 33Q1 30 -15 13Z')
      c.clip(outline)
      const b=mix(-ry-5,ry+9,blink)
      const path=new Path2D()
      path.moveTo(-42,-47);path.lineTo(42,-47);path.lineTo(42,b)
      path.quadraticCurveTo(0,b+13,-42,b);path.closePath()
      paint(c,path,tint(c,0,-ry,0,ry,'#f1e2c7','#f8ead1','#fff8e4'))
      c.restore()
      alpha(c,ease(.58,.89,blink),()=>{
        c.save();c.translate(x,y)
        const r=near?21:12
        const closed=new Path2D()
        closed.moveTo(-r,11);closed.quadraticCurveTo(0,-1,r,8)
        closed.quadraticCurveTo(r+4,8,r+8,4)
        paint(c,closed,null,4.45,'#2a191b')
        c.restore()
      })
    }
  }
  c.restore()
  c.restore()
}
function cabin(w:number,h:number,t:number){
  const f=scope(w,h,662,276,962,673,.682,.511,.625)
  return zoom(f,543,348,.992+.063*ease(96.53,102.39,t)+.37*ease(102.36,104,t))
}
export const hub=(w:number,h:number,t:number)=>at(cabin(w,h,t),576.12,344.25)
export const recording:Shot=(c,w,h,time,a)=>{
  const t=time-marks.audio
  const f=cabin(w,h,time)
  set(c,f,a.saloon)
  // The skyline slips behind the fixed muntins of the carriage.
  c.save()
  c.clip(new Path2D('M618 254L931 147V353L618 325Z'))
  for(let i=0;i<22;i++){
    const p=rem(i*.1721-t*.125),k=.18+(i%4)*.083
    const x=606+367*p,y=319+26*p
    c.fillStyle='#86452b3d';c.fillRect(x,y-74*k,27*k,90*k)
  }
  spot(c,843,285,177,111,'#fff6c477','#edbe7000')
  c.restore()
  listener(c,t,a.monitor)
  deck(c,t,a.magnetic)
  flecks(c,time,721,193,527,334)
  c.restore()
}
