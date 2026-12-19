import {type C,type Point,ease,mix,windowed,paint,spot,tint,TAU} from '../overture/paint.ts'
import {plane,filament,cubic} from '../august/stage.ts'
import {scope,at,set,alpha,rand,edge,star,rem,zoom} from './stage.ts'
import type {Shot} from './art.ts'

function desk(w:number,h:number,t:number){
  const f=scope(w,h,598,328,933,586,.695,.528,.609)
  return zoom(f,658,331,.972+.146*ease(29,36.52,t))
}
const page=plane([539,308],[640,287],[752,377],[641,414])
export const margin=(w:number,h:number,t:number)=>at(desk(w,h,t),...page(.33,.49))
export const folio:Shot=(c,w,h,t,a)=>{
  const f=desk(w,h,t)
  set(c,f,a.folio)
  const glow=ease(30,32,t)
  c.save();c.globalCompositeOperation='screen'
  alpha(c,.38*glow,()=>spot(c,611,358,280,97,'#fff2ae','#ffc95700'))
  c.restore()
  for(let i=0;i<11;i++){
    const p=.09+i*.074,ink=ease(30.25+i*.235,30.71+i*.235,t)
    const u=mix(.06,.89-.16*rand(i),ink)
    if(ink>0){
      edge(c,page(.06,p),page(u,p),1.23,'#78523699')
      star(c,...page(u,p),5*(1-ink)+1)
      const [x,y]=page(u,p)
      if(ink>.87)paint(c,'M'+(x+2)+' '+(y-1)+'l2 2 4 -6',null,1.8,'#226653')
    }
  }
  for(let j=0;j<6;j++){
    const p=rem(.16*(t-31)+.169*j)
    const strength=windowed(p,0,.17,.78,1)*ease(30.62+j*.24,31.57+j*.24,t)
    const path=(u:number):Point=>cubic([607,361],[927-9*j,261],[444+30*j,175],[744+j*13,17],u)
    alpha(c,strength*.8,()=>{
      filament(c,path,Math.max(0,p-.298),p,'#ffcf76',1.4)
      star(c,...path(p),4.7+1.2*Math.sin(7*t+j),j*.3)
    })
  }
  c.save();c.globalCompositeOperation='lighter'
  for(let i=0;i<164;i++){
    const age=rem(t*(.1+rand(i)*.15)+rand(i*33))
    const [x,y]=cubic([603,357],[947,241],[487,199],[720,5],age)
    const angle=i*TAU/10+t*3.4,z=Math.cos(angle)
    const size=(.58+rand(72*i)**4*3.3)*(1+z*.25)
    c.globalAlpha=(.5+.39*z)*windowed(age,0,.05,.82,1)*glow
    const u=x+Math.sin(angle)*(19+rand(i-17)*76),v=y+27*z+21*rand(71*i)
    if(i%4===2){
      const sym=['∀','∃','+','∈','→','∑','≠','∧'][(i>>>2)%8]
      c.font='600 '+(size*3+6.6)+'px Jet';c.fillStyle='#fcdc9c';c.fillText(sym,u,v)
    }else if(size>=2.42)star(c,u,v,size*1.1,angle*.16)
    else {c.fillStyle='#ffdf83';c.fillRect(u,v,size,size)}
  }
  c.restore()
  c.restore()
}

// Both edges of a turning sheet pass over the lens at the cut.
export function leaf(c:C,w:number,h:number,t:number,offset:number,reverse=false){
  const dt=t-offset
  if(Math.abs(dt)>.516)return
  const u=ease(-.516,.516,dt)
  const sign=reverse?-1:1
  const diag=Math.hypot(w,h)*1.055
  c.save();c.translate(w*.5,h*.5);c.scale(sign,1);c.rotate(-.137+.21*u)
  c.translate(diag*(1-2*u)*1.29,0)
  const g=tint(c,-.601*diag,0,.601*diag,0,'#8f572c','#f6dc9b','#fff4d6','#fff6dd','#eabf80','#b77742')
  c.fillStyle=g;c.fillRect(-diag*.601,-diag,1.202*diag,diag*2)
  c.fillStyle=tint(c,-diag*.691,0,-diag*.601,0,'#1d0c0800','#32190e72')
  c.fillRect(-diag*.691,-diag,.09*diag,2*diag)
  c.strokeStyle='#a95f2945';c.lineWidth=1.5
  c.strokeRect(-diag*.567,-diag,1.134*diag,diag*2)
  c.restore()
}
