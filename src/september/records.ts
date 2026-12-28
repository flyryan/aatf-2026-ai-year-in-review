import {type C,ease,type as label,tint,spot,pulse,mix,oval,paint} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'
import {box} from '../august/stage.ts'
import type {Shot} from './art.ts'
import {travel} from './camera.ts'
import {scope,at,set,alpha,flecks,edge} from './stage.ts'

const units=5/3
function hall(w:number,h:number,t:number){
  const rise=travel(t,[[150.64,0],[152.63,.042],[154.69,.37],[156.38,.852],[158.81,.971],[160.8,1]])
  const span=travel(t,[[150.55,1104],[152.64,974],[154.69,786],[156.37,531],[158.82,451],[160.88,342]])
  return scope(w,h,mix(374,357,rise)*units,mix(176,288,rise)*units,
    span,span*.548,.697,mix(.514,.56,rise),.623)
}
export const session=(w:number,h:number,t:number)=>at(hall(w,h,t),376*units,196*units)
export const proposal=(w:number,h:number,t:number)=>at(hall(w,h,t),369*units,298*units)

// The rubber meets the paper on the sound of the press. The desk is seen at an
// angle, so the block stands on the slanted page and its handle points straight up.
export const press=156.71
const page={x:356,y:290},seat={x:15,y:13,turn:-.165}
function onPage(x:number,y:number,sheet=-.059){
  const a=Math.cos(seat.turn),b=Math.sin(seat.turn),u=seat.x+x*a-y*b,v=seat.y+x*b+y*a
  const p=u*Math.cos(sheet)-v*Math.sin(sheet),q=u*Math.sin(sheet)+v*Math.cos(sheet)
  return [page.x+p-.21*q,page.y+.175*p+.558*q] as const
}
export function handStamp(t:number,right:number){
  if(t<press-.7||t>press+.95)return
  const fall=sat((t-press+.24)/.24),[x,y]=onPage(0,0)
  const away=t<press?1-ease(press-.7,press-.17,t):ease(press+.2,press+.95,t)
  const lift=t<press?1-fall*fall:ease(press+.05,press+.5,t)
  return {x:mix(x,right+58,away),y:y-13*away,lift}
}
function pressStamp(c:C,t:number,right:number){
  const q=handStamp(t,right)
  if(!q)return
  const [ox,oy]=onPage(0,0),up=27*q.lift
  c.save();c.translate(q.x-ox,q.y-oy)
  alpha(c,1-.5*q.lift,()=>spot(c,ox+4+.5*up,oy+5+.16*up,46+.3*up,15+.12*up,'#1c0d09c9','#260f0972','#2a120a00'))
  c.translate(0,-up)
  const base=([[-37,-15],[37,-15],[37,15],[-37,15]] as const).map(([x,y])=>onPage(x,y))
  // One band of the block, from height a to height b above the page.
  const band=(a:number,b:number)=>{
    const [,,[rx,ry],[lx,ly]]=base
    return 'M'+lx+' '+(ly-a)+'L'+rx+' '+(ry-a)+'V'+(ry-b)+'L'+lx+' '+(ly-b)+'Z'
  }
  const [lx]=base[3],[rx]=base[2]
  paint(c,band(0,2.6),'#54211b',.9,'#21110f')
  paint(c,band(2.6,5),tint(c,lx,0,rx,0,'#7e5526','#f2c777','#a06a2c','#e3ad5b','#6d451e'),.7,'#2c1a12')
  paint(c,band(5,13),tint(c,lx,oy,rx,oy+9,'#8f3f28','#a94f30','#74301f','#57221a'),1,'#26130f')
  const top=base.map(([x,y])=>x+' '+(y-13)).join('L')
  paint(c,'M'+top+'Z',tint(c,lx,oy-26,rx,oy-2,'#c56e45','#b5603a','#8f3f28'),1,'#26130f')
  c.translate(ox,oy-13)
  oval(c,2,1.5,16,8.6,'#220f0c7a')
  const ring=(r:number,y:number,...colors:string[])=>oval(c,0,y,r,r*.56,tint(c,-r,0,r,0,...colors),0,.9,'#26130f')
  ring(13,-.6,'#e9b665','#8b5a25','#e0a951','#5f3a1a')
  ring(11.4,-2.4,'#a94f30','#7b321f','#481b17')
  const turned=tint(c,-12,0,12,0,'#8f3f28','#e27a4c','#ad452c','#7a291f','#4d1a18')
  paint(c,'M-7.4 -3Q-3.6 -10 -5.2 -16Q-12.6 -20 -11.6 -28Q-10 -36.4 0 -36.4T11.6 -28Q12.6 -20 5.2 -16Q3.6 -10 7.4 -3Q0 1.6 -7.4 -3Z',turned,1,'#26130f')
  paint(c,'M-5.2 -16Q0 -13.2 5.2 -16',null,.8,'#3f1a16aa')
  c.save();c.translate(-4.4,-30.4);c.rotate(-.5);oval(c,0,0,3.6,1.9,'#ffd9a6b8');c.restore()
  c.restore()
}

function dossier(c:C,t:number,right:number){
  const u=ease(152.76,153.51,t)
  if(!u)return
  // It arrives along the top of the desk. Let the cover stop first,
  // then let the loose leaves settle against the fold.
  const tap=pulse(t,press,.071)
  const slide=travel(t,[[152.76,73],[152.998,29],[153.29,4],[153.51,0]])
  const slip=pulse(t,153.32,.142)
  c.save()
  // Upright on a phone all of its way is in the picture: there it would stand at once.
  c.globalAlpha*=ease(152.76,152.88,t)
  // Approach from the reader's side so the cover misses the two mic bases.
  c.translate(page.x-.66*slide,page.y+slide-.76*slip+.43*tap)
  c.transform(1,.175,-.21,.558+.058*(1-u),0,0)
  c.rotate(.056*(1-u)-.059-.021*slip)
  spot(c,4,6,85,54,'#180e16ec','#180e15a9','#200f1100')
  const cover=new Path2D('M-59 39V-39L-57-41H-28L-24-36H62L63 39Z')
  paint(c,cover,tint(c,-60,-17,65,18,'#612b23','#c45834','#611d18'),.95,'#311c1a')
  for(const i of [2,1,0]){
    c.save()
    c.translate(.78*i-.86*(3-i)*slip,1.04*i)
    c.rotate(.014*(1+i)*slip)
    box(c,-54,-33,108,67,.951,i?'#f1d4a1':tint(c,-45,-36,32,33,'#f8db9c','#fff2c7','#e3bf80'),.61,'#65472b')
    c.restore()
  }
  edge(c,[-43,-11],[43,-11],.84,'#914830')
  label(c,'Agent logs',-43,-16,12.32,'#3a2923','700 Gotham','left',85)
  for(let i=0;i<6;i++){
    const y=-5+i*5.34
    edge(c,[-43,y],[-37,y],1.6,'#b55532')
    edge(c,[-35,y],[-23,y],1.28,'#68543a')
    edge(c,[-21,y],[8+(i*47)%24,y],1.28,'#665338')
    edge(c,[33,y],[42,y],1.28,'#b09260')
  }
  // This is a request to the Council. Never stamp it as an enacted law.
  // The rubber hides the mark while it presses.
  alpha(c,Number(t>=press),()=>{
    c.translate(seat.x,seat.y);c.rotate(seat.turn)
    c.scale(1+.066*tap,1+.108*tap)
    box(c,-34,-12,68,24,2.6,'#f7dda9f7',1.64,'#a13529')
    label(c,'PROPOSAL',0,5.29,13.26,'#982c1e','900 Gotham','center',62.01)
  })
  c.restore()
  pressStamp(c,t,right)
}
export const hearings:Shot=(c,w,h,t,a)=>{
  const f=hall(w,h,t)
  set(c,f,a.council);c.scale(units,units)
  flecks(c,t,392,157,296,330,54,.65)
  const on=ease(151.78,152.6,t)
  alpha(c,on,()=>{
    c.globalCompositeOperation='screen'
    spot(c,451.93,251.74,6,3.4,'#ff5330eb','#eb501900')
    oval(c,451.93,251.74,1.14,.84,'#ff8751')
  })
  dossier(c,t,(f.left+f.width)/units)
  c.restore()
}
