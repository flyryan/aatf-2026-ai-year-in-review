import {type C,type Point,ease,mix,oval,spot,tint,type} from '../overture/paint.ts'
import {rand,sat} from '../stage/math.ts'
import {type Shot,alpha,at,cream,filament,lens,plane,plate,portrait,view,zoom} from './stage.ts'
import {cues} from './timing.ts'

// One point per agent in the approximate count. These are the participants
// in the investigation's reconstruction, separate from July's log entries.
const rows=30,cols=40
// They stand on the open floor, clear of the feet of the pillars on both sides.
const ground=plane([689,253],[848,262],[866,451],[456,412])
const red='#ff9271',cold='#9ed0df'
const points=Array.from({length:cols*rows},(_,i)=>{
  const y=Math.floor(i/cols),x=i%cols
  const a=(x+.5)/cols,b=(y+.5)/rows
  const [px,py]=ground(a,b)
  return {x:px,y:py,r:1.02+b*1.31,appear:(1-b)*.91+a*.18,rank:rand(i+17),order:0}
})
points.slice().sort((a,b)=>a.rank-b.rank).forEach((p,i)=>{p.order=i})
export const agents=points.length,joined=points.filter(p=>p.order<700).length
const bursts=Array.from({length:19},(_,k)=>cues.contact+(k/19)**.77*3.38)
export const links=Array.from({length:95},(_,i)=>{
  const src=points[Math.floor(rand(i*31+5)*agents)]
  const dest=points[Math.floor(rand(i*39+457)*agents)]
  const start=bursts[Math.floor(i/5)]+i%5*.039
  const height=14+Math.hypot(src.x-dest.x,src.y-dest.y)*(.128+.21*rand(3*i))
  const travel=.53+.46*rand(4*i+12)
  const path=(u:number):Point=>[mix(src.x,dest.x,u),mix(src.y,dest.y,u)-height*4*u*(1-u)]
  return {path,start,travel}
})
function hall(w:number,h:number,t:number){
  const arrive=ease(75.8,78.48,t),push=ease(78.35,84.62,t),leave=ease(83.95,86.14,t)
  const f=view(w,h,663,309,879,554,.691,.53,.631)
  return zoom(f,683,293,.838+.162*arrive+.11*push+leave*1.47,w*(.147*(1-arrive)-.113*leave),-h*.072*push)
}
export const signal=(w:number,h:number,t:number)=>at(hall(w,h,t),683,293)

function particles(c:C,t:number,low:boolean){
  const shade=ease(81.43,82.02,t)
  c.save();c.globalCompositeOperation='screen'
  for(const p of points){
    const arrive=low?1:ease(76.78+p.appear,77.31+p.appear,t)
    const warning=p.order>=joined?0:ease(cues.joined-.12+p.order*.001,cues.joined+.24+p.order*.001,t)
    if(arrive<=0)continue
    const fade=1-.44*shade*(1-warning)
    const strength=arrive*fade
    c.globalAlpha=.69*strength
    c.fillStyle=cold
    c.fillRect(p.x-p.r,p.y-p.r*.56,2*p.r,1.12*p.r)
    c.globalAlpha*=.22
    c.fillRect(p.x-p.r*1.62,p.y-p.r,3.24*p.r,2*p.r)
    if(!warning)continue
    // Height as well as colour separates the agents that joined in.
    const d=p.r*warning*(3.66+1.83*rand(p.order+15))
    c.fillStyle=red;c.globalAlpha=.63*warning
    c.fillRect(p.x-p.r*.46,p.y-d,.92*p.r,d)
    c.globalAlpha=.93*warning
    c.fillRect(p.x-p.r,p.y-d-p.r*.72,p.r*2,p.r*1.44)
    c.globalAlpha*=.17
    c.fillRect(p.x-p.r*2,p.y-d-p.r*1.6,p.r*4,p.r*3.2)
  }
  c.restore()
}

export const network:Shot=(c,w,h,t,a,low)=>{
  const f=hall(w,h,t)
  c.save();lens(c,f);plate(c,f,a.isolation)
  c.fillStyle=tint(c,0,184,0,480,'#07132098','#050f1a7a','#020a170d')
  c.fillRect(f.left,f.top,f.width,f.width*h/w)
  const alarm=ease(cues.joined-.09,82.47,t)
  spot(c,671,330,244,111,'#75c7ea3a','#2e658d00')
  if(alarm)alpha(c,alarm,()=>spot(c,664,317,240,129,'#e961573b','#c5492100'))
  particles(c,t,low)
  for(const {start,travel,path} of links){
    const progress=low?.63:(t-start)/travel
    if(progress<=0||progress>1.46)continue
    const u=sat(progress),x=low?0:sat(progress-.46)
    const ink=start>cues.joined?red:cold
    alpha(c,low?.16:.44,()=>filament(c,path,x,u,ink,.91,19))
    if(!low){
      const [px,py]=path(u)
      alpha(c,1-ease(1,1.32,progress),()=>{
        oval(c,px,py,1.46,1.46,cream)
        spot(c,px,py,9,9,ink+'94',ink+'00')
      })
    }
  }
  c.restore()
  const mobile=portrait(w,h),size=mobile?Math.min(.045*w,h*.023):Math.min(w*.022,h*.038)
  const x=mobile?w*.5:w*.695,y=mobile?h*.422:h*.224
  const power=low?1:ease(77.29,77.73,t)*(1-ease(83.84,84.64,t))
  alpha(c,power,()=>{
    spot(c,x,y+size*.27,size*10,size*3.58,'#061524ef','#071626b5','#08152100')
    type(c,'~1,200 agents communicated',x,y,size*.89,cream,'700 Gotham','center',w*(mobile?.86:.49))
    const sent=low?1:ease(79.1,79.71,t)
    // Both lines have the same place, so the first is gone before the next one comes.
    const gone=low?1:ease(cues.joined-.28,cues.joined,t)
    const attack=low?1:ease(cues.joined,cues.joined+.42,t)
    alpha(c,sent*(1-gone),()=>type(c,'70,000+ messages and files',x,y+size*1.27,size*.858,cold,'700 Gotham','center',w*(mobile?.87:.47)))
    alpha(c,attack,()=>type(c,'~700 joined the attack',x,y+size*1.27,size*.95,red,'700 Gotham','center',w*(mobile?.87:.47)))
  })
}
