import {type C,type Point,TAU,pulse,ease} from '../overture/paint.ts'
import {type View,dissolve,line,halo,sparkle} from './light.ts'
import {closeup} from './closeup.ts'
import {moon} from './highair.ts'
import {gesture,position,stage,wingCycle} from './choreography.ts'
import {type Paper,fold,project} from './origami.ts'
import {rand} from '../stage/math.ts'
import type {Art} from './art.ts'

type Disc={x:number,y:number,r:number}
function trail(c:C,s:number,t:number,id:Paper,bright?:Disc){
  const age=Math.min(t-50.55,1.58)
  if(age<.013)return
  const path:Point[]=[]
  const n=91
  const frames=age/(n-1)
  const radius=.0083*s
  const band=id?'#ff8544':'#ffd573'
  for(let i=0;i<n;i++){
    const [x,y]=project(position(id,t-i*frames))
    path.push([x*s,y*s])
  }
  const paint=()=>{
    c.lineCap='round'
    for(const [a,w,col] of [[.047,9.87,band],[.158,4,band],[.89,.98,id?'#ffdaa1':'#fffeca']] as const){
      for(let i=1;i<n;i++){
        const q=1-i/n
        c.globalAlpha=a*q
        line(c,path[i-1],path[i],radius*w*(.4+.66*q),col)
      }
    }
    // Mint each spark at an actual point of flight. Its age is absolute
    // so it keeps that position as the bird and both trails move on.
    const head=Math.floor(t*178),base=Math.floor((t-age)*178)
    for(let i=base+1;i<=head;i++){
      const dt=t-i/178,u=dt/1.58
      const j=Math.min(n-2,Math.floor(dt/frames))
      const fraction=dt/frames-j
      const w=(.69+rand(i*37)**4*5.51)*s/378
      const x=path[j][0]+(path[j+1][0]-path[j][0])*fraction+s*(rand(i*39)-.5)*(.012+.28*u)
      const y=path[j][1]+(path[j+1][1]-path[j][1])*fraction+s*((rand(i*726)-.5)*(.018+.25*u)+.124*u*u)
      c.globalAlpha=(1-u*u)*(.43+.57*Math.cos(i*7+t*5)**2)
      halo(c,x,y,w*3.35,w*3.35,id&&i%3===0?'rose':'gold')
      if(i%6===0)sparkle(c,x,y,w*1.94,.09*t+u)
    }
  }
  c.save()
  c.globalCompositeOperation='screen'
  paint()
  c.restore()
  // Added light is lost on the moon, and the trail would seem to run behind it.
  // On the disc itself it is painted over, in its own colour.
  if(!bright||path.every(([x,y])=>Math.hypot(x-bright.x,y-bright.y)>bright.r+.12*s))return
  c.save()
  c.beginPath();c.arc(bright.x,bright.y,bright.r,0,TAU);c.clip()
  paint()
  c.restore()
}
function fly(c:C,s:number,t:number,id:Paper){
  const pose=gesture(id,t)
  if(t<=50.548||!pose.size)return
  const phase=wingCycle(id,t)
  const force=.27+.51*Math.cos(.86*t+id*1.254)**2+.28*pulse(t,62.82,.86)
  const [x,y]=project(pose.at)
  c.save()
  c.globalCompositeOperation='screen'
  const dot=.2+s*.16*(1-ease(50.75,51.45,t))
  halo(c,x*s,y*s,dot,dot)
  c.restore()
  fold(c,pose,phase,force,id,s,.62)
}
export function journey(c:C,v:View,t:number,art:Art){
  const {x,y,s}=stage(v,t)
  if(t<50.55)return
  c.save()
  c.translate(x,y)
  const birds:Paper[]=position(0,t)[2]<position(1,t)[2]?[1,0]:[0,1]
  if(t<59.44){
    const {at,r}=moon(v,t),disc={x:at[0]-x,y:at[1]-y,r}
    for(const id of birds)trail(c,s,t,id,disc)
    for(const id of birds)fly(c,s,t,id)
  }else{
    if(t<64.9)trail(c,s,t,0)
    if(t<63.58)fly(c,s,t,0)
    c.restore();closeup(c,v,t,art);c.save();c.translate(x,y)
    if(t<65.85)trail(c,s,t,1)
    if(t<65.44)fly(c,s,t,1)
  }
  c.globalCompositeOperation='screen'
  const flare=pulse(t,50.84,.289)
  dissolve(c,flare,()=>{
    halo(c,0,s*.4,267,128)
    halo(c,0,s*.4,290,15,'white')
    sparkle(c,0,s*.4,147,.32)
  })
  c.restore()
}
