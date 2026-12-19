import {type C,ease,type as label,tint,spot,pulse,mix,oval,paint,windowed} from '../overture/paint.ts'
import {box} from '../august/stage.ts'
import type {Shot} from './art.ts'
import {travel} from './camera.ts'
import {scope,at,set,alpha,flecks,edge} from './stage.ts'

const units=5/3
function hall(w:number,h:number,t:number){
  const rise=travel(t,[[150.64,0],[152.63,.042],[154.69,.37],[156.38,.852],[158.81,.971],[160.8,1]])
  const span=travel(t,[[150.55,1104],[152.64,974],[154.69,786],[156.37,531],[158.82,451],[160.88,342]])
  return scope(w,h,mix(374,365,rise)*units,mix(176,282,rise)*units,
    span,span*.548,.697,mix(.514,.56,rise),.623)
}
export const session=(w:number,h:number,t:number)=>at(hall(w,h,t),376*units,196*units)
export const proposal=(w:number,h:number,t:number)=>at(hall(w,h,t),367*units,280*units)

function dossier(c:C,t:number){
  const u=ease(152.76,153.51,t)
  if(!u)return
  const tap=pulse(t,156.71,.071)
  c.save()
  c.translate(365+125*(1-u),283+108*(1-u)+.76*tap)
  c.transform(1,.096,-.21,.61+.19*(1-u),0,0)
  c.rotate(.32*(1-u)-.069)
  spot(c,4.5,5.5,86,56,'#180e16ec','#180e15a9','#200f1100')
  const cover=new Path2D('M-59 39V-39L-57-41H-28L-24-36H62L63 39Z')
  paint(c,cover,tint(c,-60,-17,65,18,'#612b23','#c45834','#611d18'),.95,'#311c1a')
  for(const i of [2,1,0]){
    c.save()
    c.translate(.78*i,1.04*i)
    box(c,-54,-33,108,67,.951,i?'#f1d4a1':tint(c,-45,-36,32,33,'#f8db9c','#fff2c7','#e3bf80'),.61,'#65472b')
    c.restore()
  }
  edge(c,[-43,-11],[43,-11],.6,'#89502b')
  label(c,'Agent logs',-43,-16,12.32,'#3a2923','700 Gotham','left',85)
  for(let i=0;i<6;i++){
    const y=-5+i*5.34
    edge(c,[-43,y],[-37,y],1.6,'#b55532')
    edge(c,[-35,y],[-23,y],1.28,'#68543a')
    edge(c,[-21,y],[8+(i*47)%24,y],1.28,'#665338')
    edge(c,[33,y],[42,y],1.28,'#b09260')
  }
  // This is a request to the Council. Never stamp it as an enacted law.
  const writing=ease(155.01,155.91,t)
  if(writing>0)edge(c,[-43,-10],[-43+85*writing,-10.5],1.38,'#b44225')
  alpha(c,ease(156.704,156.763,t),()=>{
    c.translate(15,13);c.rotate(-.165)
    box(c,-34,-12,68,24,2.6,'#f7dda9f7',1.64,'#a13529')
    label(c,'PROPOSAL',0,5.29,13.26,'#982c1e','900 Gotham','center',62.01)
  })
  c.restore()
}
export const hearings:Shot=(c,w,h,t,a)=>{
  const f=hall(w,h,t)
  set(c,f,a.council);c.scale(units,units)
  flecks(c,t,392,157,296,330,54,.65)
  // The microphone lamp comes on at the dry switch in the score.
  const on=ease(152.41,152.48,t)
  alpha(c,on,()=>{
    c.globalCompositeOperation='screen'
    spot(c,451.93,251.74,6,3.4,'#ff5330eb','#eb501900')
    oval(c,451.93,251.74,1.14,.84,'#ff8751')
  })
  dossier(c,t)
  c.restore()
}

function archive(w:number,h:number,t:number){
  const step=ease(159.67,162.56,t)
  return scope(w,h,units*(362+12*step),units*(203-31*step),
    travel(t,[[159,894],[160.64,722],[162.26,489],[165.93,434],[169.27,748]]),
    345-95*step,.682,.516,.627)
}
export const notice=(w:number,h:number,t:number)=>at(archive(w,h,t),321.28*units,206.22*units)

function report(c:C,t:number){
  const u=ease(161.52,162.73,t)*(1-ease(166.71,167.79,t))
  if(!u)return
  // The sheet rises between two existing folders. Its bottom remains
  // occluded by the tabs in front even when the label is fully raised.
  c.save()
  c.clip(new Path2D('M280 0H518V193L418 189L383 199L369 199L364 201L356 201L355 204L350 203L347 201L335 201L330 200L280 195Z'))
  c.translate(361+16*u,222-63*u)
  c.transform(.146+.565*u,.037-.063*u,-.017-.071*(1-u),.74+.21*u,0,0)
  c.rotate(-.086*(1-u))
  const cover=new Path2D('M-63-42V-54H-17L-11-48H63V46H-63Z')
  paint(c,cover,tint(c,0,-50,0,44,'#ffebaf','#deaa67','#c5874e'),1.37,'#3c2c21')
  box(c,-57,-43,114,86,1,tint(c,-31,-40,24,48,'#f9dfab','#fff7da','#f2cf99'),.85,'#9c6835')
  label(c,'Medicare',0,-23,15,'#34282a','700 Gotham','center',99)
  label(c,'statistics',0,-7.5,15,'#34282a','700 Gotham','center',99)
  edge(c,[-46,-2],[46,-2],.84,'#9e7647')
  label(c,'June 18',0,31,13,'#992e22','700 Gotham','center',99)
  label(c,'Access date',0,12,10.3,'#775437','600 Jet','center',83)
  alpha(c,windowed(t,162.54,162.92,165.75,166.64),()=>{
    const draw=ease(162.54,163.38,t)
    edge(c,[-39,34],[-39+draw*78,34],1.1,'#a7391d')
  })
  c.restore()
}

export const disclosure:Shot=(c,w,h,t,a)=>{
  const f=archive(w,h,t)
  set(c,f,a.drawers);c.scale(units,units)
  flecks(c,t,239,132,361,280,96,.71)
  const light=ease(160.635,160.73,t)*(.68+.21*Math.cos((t-160.67)*5.4))
  alpha(c,light,()=>{
    c.globalCompositeOperation='screen'
    spot(c,321.24,206.18,22,23,'#ff6e41e8','#ff250061','#e4460a00')
    oval(c,321.24,206.18,1.84,2.27,'#ffdbad')
  })
  // Metal latch lifts off the face as the record comes out.
  const lift=ease(160.46,160.66,t)*(1-ease(160.71,161.15,t))
  if(lift){
    c.save();c.translate(300.1,243.39);c.rotate(.115)
    paint(c,'M-10-1L-9 3Q0 7 10 3V-4H-10Z','#30383c')
    paint(c,'M-10-1Q-4 0 10-1',null,2.38,'#201920')
    c.translate(0,-3.41*lift)
    paint(c,'M-10 0Q-2 2 10 0',null,2.71,'#241814')
    paint(c,'M-10 0Q-2 2 10 0',null,1.64,'#c6862f')
    paint(c,'M-10-.35Q-2 1 10-.35',null,.59,'#ffe3a0')
    c.restore()
  }
  report(c,t)
  c.restore()
}
