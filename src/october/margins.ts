import {type C,type Point,ease,pulse,tint,windowed} from '../overture/paint.ts'
import {alpha,edge,rand,star} from '../september/stage.ts'
import {point} from './cupola.ts'
import {type Orbit,type Volume,axis} from './bindings.ts'
import {type Visible} from './cases.ts'
import {surface} from './leaf.ts'
import {polygon} from './studio.ts'
import {glow} from './light.ts'

// A glancing reflection rises from each row at the instant it is struck.
// Keep the leaves translucent and the bindings intact. These are papers
// to revisit, not claims that their conclusions were wrong.
export function margin(cam:Orbit,v:Volume,t=cam.t){
  const dt=t-v.arrival
  const seed=v.serial
  const a=rand(seed+359),b=rand(seed+237),d=rand(seed*74)
  const span=1.316+.715*a,age=Math.max(0,dt)/span
  const pull=1-(1-age)**2
  const dx=(v.x-axis)/v.range,dy=(v.top-424)/v.range
  const side=dx<0?-1:1
  const lift=pull*(38+70*b)
  const x=v.x+dx*lift+side*37*Math.sin(4*age)
  const y=v.top+(v.base-v.top)*.44+dy*lift-192*pull+205*age*age
  const z=v.z+(176+419*d)*pull
  const at=cam.arc(x,y,z)
  const w=(54+36*d)*ease(0,.267,age)*(1-ease(.523,1,age))
  const yaw=age*side*(2.39+4.32*b)
  const roll=age*side*(.79+3.8*d)+.32*Math.sin(6*age+b*5)
  const pitch=age*(a-.47)*5.13
  const curve=1.62*Math.sin(7.4*age+a*4)
  return {age,at,w,yaw,roll,pitch,curve}
}

export function reflections(c:C,cam:Orbit,list:Visible[]){
  if(cam.reaction||cam.t<168.34||cam.t>172.01)return
  const haze=glow()
  c.save()
  c.globalCompositeOperation='screen'
  for(const {v,dt} of list){
    if(dt<0||dt>2.06||v.range<140||v.range>979||v.serial%6!==1)continue
    const {age,at,w,yaw,roll,pitch,curve}=margin(cam,v)
    if(age>=1||at.depth<98)continue
    const k=cam.focal/at.depth,r=w*k
    if(at.x<-r||at.x>cam.w+r||at.y<-r||at.y>cam.h+r)continue
    const {x,y}=at
    const fade=windowed(age,.018,.217,.574,.94)
    if(fade<.01)continue
    const xy=surface(cam,at,w,1.33*w,yaw,pitch,roll,curve)
    const trail=margin(cam,v,cam.t-.09).at
    alpha(c,fade*(.46+.48*pulse(age,.374,.178)),()=>{
      edge(c,[trail.x,trail.y],[x,y],1.4*k,'#ffbe5b85')
      const pairs:Point[]=[]
      for(let i=0;i<=7;i++)pairs.push(point(xy(i/7,0)))
      for(let i=7;i>=0;i--)pairs.push(point(xy(i/7,1)))
      const gradient=tint(c,...pairs[0],...pairs[8],'#fffed9df','#ffc27022','#93fff984')
      c.drawImage(haze,x-r*1.2,y-r*1.2,r*2.4,r*2.4)
      polygon(c,pairs,gradient,1.76*k,'#ffefb0')
      for(let i=0;i<5;i++){
        const h=.25+i*.121
        edge(c,point(xy(.158,h)),point(xy(i===4?.613:.842,h)),1.32*k,'#ffe699b0')
      }
      star(c,...pairs[0],6.81*k)
    })
  }
  c.restore()
}
