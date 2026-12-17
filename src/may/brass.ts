import {type C,type Point,ease,paint,oval,mix,tint,pulse,spot,type} from '../overture/paint.ts'
import type {Art} from './art.ts'
import {edges,pins,unitPairs,tiltAt} from './pins.ts'
import {linkAt} from './timing.ts'

const outline='#432317'
export const spacing=104
export function joint(c:C,x:number,y:number,r:number,lit=0){
  c.save();c.translate(x,y);c.scale(r,r)
  const ring=tint(c,-.7,-.9,.5,.9,'#f6cb81','#fff1b1','#d79243','#9e5522','#bd7739')
  oval(c,0,.17,1,1,'#784529',0,.13,outline)
  oval(c,0,0,1,1,ring,0,.095,outline)
  oval(c,0,0,.69,.69,'#965125',0,.073,'#ffe298')
  oval(c,0,0,.52,.52,ring,0,.087,outline)
  oval(c,-.18,-.26,.17,.09,'#fff6ce',-.37)
  if(lit>.001){
    c.globalCompositeOperation='lighter';c.globalAlpha*=lit
    spot(c,0,0,3,3,'#ffb235cc','#ffa02f50','#fb862d00')
  }
  c.restore()
}
function rod(c:C,a:Point,b:Point,lit:number,reveal:number,bonus:boolean){
  if(!reveal)return
  c.save()
  const [x,y]=a
  c.translate(x,y);c.rotate(Math.atan2(b[1]-y,b[0]-x))
  c.lineCap='round'
  const end=spacing*reveal
  const path=new Path2D();path.moveTo(0,0);path.lineTo(end,0)
  c.save();c.translate(-1,4);paint(c,path,null,11,'#110e1499');c.restore()
  paint(c,path,null,10,outline)
  paint(c,path,null,7.9,tint(c,0,-4,0,4,'#c57c33','#ffe39a','#cf8c46','#905222'))
  c.globalCompositeOperation='lighter'
  c.globalAlpha*=Math.min(1,lit+(bonus?.46:.02))
  paint(c,path,null,15,'#fca63145')
  paint(c,path,null,6,'#ffdf83')
  paint(c,path,null,2.1,'#ffffd9')
  c.restore()
}

// Top and side views share every point and pivot. Only the projection changes.
export function board(c:C,t:number,art:Art,over:number,manual?:number){
  const degrees=manual??tiltAt(t)
  const points=pins(degrees),count=unitPairs(points)
  const xy=points.map(([x,y]):Point=>[x*spacing,y*spacing])
  c.save()
  c.shadowColor='#170e09be';c.shadowOffsetX=-5;c.shadowOffsetY=9;c.shadowBlur=15
  c.drawImage(art.board,-225,-225,450,450)
  c.restore()
  c.save();c.globalAlpha*=over
  type(c,'6 points',0,-124,25,'#fff6d7','italic Georgia','center')
  // Show the count of completed connections, never a rounded distance.
  // The second pair is illuminated a beat later, but is already valid.
  const label=manual!==undefined||t>=46.11?count:edges.slice(0,7).filter((_,i)=>t>=linkAt(i)).length
  if(label>0){
    type(c,label+' '+(label===1?'pair':'pairs'),0,137,34,'#fff2c9','700 Gotham','center')
    if(manual===undefined)type(c,'one unit apart',0,163,18,'#fff5d8','500 Work','center')
  }
  c.restore()
  for(const [i,[u,v]] of edges.entries()){
    const extra=i>=7
    if(extra&&count<9)continue
    const since=t-linkAt(i)
    const rise=manual!==undefined?1:extra?ease(-.04,.13,since):1
    const flash=manual!==undefined?.15:pulse(since,0,.154)
    rod(c,xy[u],xy[v],flash,rise,extra)
  }
  for(const [i,[x,y]] of xy.entries()){
    const tick=i===3?40.36:i===4?41.38:0
    const light=manual===undefined?Math.max(pulse(t,tick,.133),pulse(t,linkAt(i),.217),i>0&&i<5?.63*pulse(t,49.8,.354):0):0
    joint(c,x,y,12.3,light)
  }
}

// Leg geometry comes from the two sockets on the mat. Moving the
// divider translates the entire fixed span, including both needles.
export function dividers(c:C){
  c.save()
  const gold=tint(c,-5,0,5,0,'#9a5925','#fff0a5','#df9942','#985423')
  paint(c,'M-4 -22H4V-12H-4Z',gold,1.35,outline)
  paint(c,'M-44 45H44V49H-44Z',tint(c,0,45,0,49,'#ffe7a2','#915423'),1,outline)
  oval(c,0,47,4,11,gold,0,1.36,outline)
  for(const side of [-1,1]){
    c.save()
    c.scale(side,1);c.rotate(-Math.atan2(spacing/2,135))
    const end=Math.hypot(spacing/2,135)
    paint(c,'M-6 1L-4 126H4L6 1Z',gold,1.65,outline)
    paint(c,'M-3 115L0 '+end+'L3 115Z',tint(c,-3,0,3,0,'#343134','#fff7db','#59505a'),1.32,'#3c2922')
    paint(c,'M-5 96L-3.2 124H3.2L5 96Z',gold,1.4,outline)
    joint(c,0,100,5.95)
    paint(c,'M-2 17L-1.6 87',null,1.38,'#fff3be')
    c.restore()
    oval(c,44*side,47,2.5,5,gold,0,1.3,outline)
  }
  oval(c,0,0,14.3,14.3,tint(c,-11,-13,8,12,'#ffde80','#fff2a7','#c28438','#79411e'),0,2,outline)
  joint(c,0,0,7.3)
  c.restore()
}
