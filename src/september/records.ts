import {type C,ease,type as label,tint,spot,pulse,mix,oval,paint} from '../overture/paint.ts'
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

function dossier(c:C,t:number){
  const u=ease(152.76,153.51,t)
  if(!u)return
  // It arrives along the top of the desk. Let the cover stop first,
  // then let the loose leaves settle against the fold.
  const tap=pulse(t,156.71,.071)
  const slide=travel(t,[[152.76,73],[152.998,29],[153.29,4],[153.51,0]])
  const slip=pulse(t,153.32,.142)
  c.save()
  // Approach from the reader's side so the cover misses the two mic bases.
  c.translate(356-.66*slide,290+slide-.76*slip+.43*tap)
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
  alpha(c,ease(156.63,156.733,t),()=>{
    c.translate(15,13);c.rotate(-.165)
    c.scale(1+.066*tap,1+.108*tap)
    box(c,-34,-12,68,24,2.6,'#f7dda9f7',1.64,'#a13529')
    label(c,'PROPOSAL',0,5.29,13.26,'#982c1e','900 Gotham','center',62.01)
  })
  c.restore()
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
  dossier(c,t)
  c.restore()
}
