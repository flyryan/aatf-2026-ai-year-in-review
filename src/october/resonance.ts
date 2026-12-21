import {type C,type Point,TAU,ease,pulse,windowed,mix,paint,spot} from '../overture/paint.ts'
import {alpha,rand,star} from '../september/stage.ts'
import {point} from './cupola.ts'
import {type Orbit,type Volume,release,axis,folio} from './bindings.ts'
import {glow} from './light.ts'
import {type Visible} from './cases.ts'
import {center,timeFor,answer,pace,rise} from './ribbons.ts'

// One pulse travels through the entire wall on the announcement. A
// smaller echo a few days later marks just one researcher's volumes.
export const linked=(v:Volume)=>v.range>=108&&v.range<=728&&rand(v.serial+17)>=.33
export const ignite=(v:Volume)=>164.96+v.range/330+.135*rand(v.serial*13)
export function ring(cam:Orbit,t:number,angle:number,offset=0){
  const r=cam.reaction?(t-answer)*pace:(t-release)*548
  return cam.arc(axis+Math.cos(angle)*(r+offset),(cam.reaction?424-rise:501)+Math.sin(angle)*(r+offset),24)
}
const seal=(cam:Orbit)=>{
  const p=folio(cam.t)
  return cam.flat(...p.page(70/133,65/176,1,p.opening))
}
function ember(c:C,[x,y]:Point,size:number){
  c.drawImage(glow(),x-size,y-size,size*2,size*2)
}

function fronts(c:C,cam:Orbit){
  const dt=cam.t-(cam.reaction?answer:release)
  const life=cam.reaction?2.41:3.08
  const u=windowed(dt,.02,.18,life*.32,life)
  if(!u)return
  const k=cam.focal/cam.distance
  alpha(c,u,()=>{
    const path=(offset:number)=>{
      const p=new Path2D()
      for(let j=0;j<=140;j++)p.lineTo(...point(ring(cam,cam.t,TAU*j/140,offset)))
      p.closePath()
      return p
    }
    const crest=path(0)
    paint(c,crest,null,62*k,'#ff8d2226')
    paint(c,crest,null,23*k,'#fd932f39')
    paint(c,crest,null,6.8*k,'#ffdf8b66')
    paint(c,crest,null,1.56*k,'#fff3ae')
    paint(c,path(-10),null,1.45*k,'#ff9e5380')
    paint(c,path(6),null,1.44*k,'#a6ffffad')
    // Tiny flecks of brass and amber make the front legible between tiers.
    for(let i=0;i<175;i++){
      const a=rand(i+230)*TAU
      const p=ring(cam,cam.t,a,rand(i+912)*50-17)
      const size=k*(2+rand(i*103)*12)
      if(p.x<-size||p.y<-size||p.x>cam.w+size||p.y>cam.h+size)continue
      ember(c,point(p),size)
    }
  })
}

function filaments(c:C,cam:Orbit,list:Visible[]){
  const {t}=cam,active=windowed(t,165.19,165.72,168.05,168.41)
  if(!active)return
  const k=cam.focal/cam.distance
  const [x,y]=point(seal(cam))
  const fading=new Path2D(),fresh=new Path2D(),tips=new Path2D()
  for(const item of list){
    const {v,anchor:a}=item
    if(!linked(v))continue
    const dt=t-ignite(v)
    if(dt<=0)continue
    const advance=ease(0,.466,dt)
    const side=Math.sign(a.x-x)
    const bow=(.31+rand(v.serial+472)*.22)*(a.y-y)
    const arc=(.24+rand(v.serial*4)*.36)*(a.x-x)
    function at(u:number):Point{
      const lift=4*u*(1-u)
      return [mix(x,a.x,u)+arc*lift*.47,mix(y,a.y,u)+lift*(bow*.19-k*(49+18*side))]
    }
    const line=dt>.69?fading:fresh
    line.moveTo(x,y)
    for(let j=1;j<=13;j++)line.lineTo(...at(advance*j/13))
    if(advance<1){
      const tip=at(advance)
      tips.moveTo(...at(Math.max(0,advance-.068)))
      tips.lineTo(...tip)
      ember(c,tip,k*16)
    }
  }
  alpha(c,active,()=>{
    paint(c,fading,null,k*1.24,'#eeb3586e')
    paint(c,fresh,null,k*5.15,'#ffc04821')
    paint(c,fresh,null,k*1.12,'#ffe878b9')
    paint(c,tips,null,k*1.55,'#fff9ce')
  })
}

function lamps(c:C,cam:Orbit,list:Visible[]){
  const {t,reaction}=cam,source=glow()
  const heads=new Path2D(),pins=new Path2D()
  for(const {k,v,anchor:{x,y},stress,dt} of list){
    if(reaction&&v.index===center)continue
    if(x<-120*k||x>cam.w+120*k||y<-120*k||y>cam.h+120*k)continue
    const tag=v.index>=0?timeFor(v.index):228
    const lit=1-ease(174.43,177.56,t)+windowed(t,tag-.05,tag+.16,tag+.28,tag+.91)
    const flame=reaction?pulse(t,tag+.041,.171):pulse(t,ignite(v)+.48,.165)
    const early=!reaction&&v.range>=108&&v.range<=728&&rand(v.serial+17)>=.33?
      ease(.392,.52,t-ignite(v)):0
    const caught=reaction?1:Math.max(early,ease(-.102,.13,dt))
    const power=lit*caught
    const size=(.71+rand(v.serial+518)*.41+.24*Math.sin(3.8*t+v.serial))
    const u=k*(stress*48+power*size*24+flame*power*13)
    if(u<.37)continue
    c.drawImage(source,x-u,y-u*1.76,2*u,3.52*u)
    const r=k*(2.88*power*size+3.55*stress)
    const path=stress>.31?heads:pins
    path.moveTo(x+r,y);path.arc(x,y,r,0,TAU)
    if((stress>.54||flame*power>.41)&&rand(v.serial+72)>.52)star(c,x,y,r*2.7)
  }
  paint(c,pins,'#ffd68da9')
  paint(c,heads,'#fffdec')
}
export function wake(c:C,cam:Orbit,list:Visible[]){
  c.save()
  c.globalCompositeOperation='screen'
  fronts(c,cam)
  filaments(c,cam,list)
  lamps(c,cam,list)
  c.restore()
}

// Bloom from the seal before the shelves light. The broad tail is still
// luminous well before its centre, so giving it a hard start flashed the
// entire wall for a frame just before the impact.
export function bloom(dt:number){
  const peak=pulse(dt,.084,.081),tail=pulse(dt,.24,.461)
  return windowed(dt,-.183,.014,1.22,1.57)*(peak+.36*tail)
}

export function flash(c:C,cam:Orbit){
  const {t,reaction}=cam,k=cam.focal/cam.distance
  const dt=t-(reaction?answer:release)
  const early=reaction?0:windowed(dt,-3.38,-2.81,-.011,.141)
  if(early>0){
    const [x,y]=point(seal(cam)),surge=pulse(dt,0,.145)
    alpha(c,early*(.64+.16*Math.cos(dt*Math.PI*5)+.58*surge),()=>{
      c.globalCompositeOperation='screen'
      spot(c,x,y,k*(38+59*surge),k*(38+59*surge),'#fff9bb','#ffae3da4','#ff641500')
      star(c,x,y,k*(11+31*surge))
    })
  }
  const power=(reaction?.56:1)*bloom(dt)
  if(!power)return
  const peak=pulse(dt,.084,.081)
  const m=folio(t)
  const p=reaction?cam.arc(axis,424-rise,22):cam.flat(...m.page(.88*(1-ease(-.01,.357,dt)),.536,3,m.opening*.68))
  const s=(reaction?.276:1)*cam.focal/p.depth
  alpha(c,power,()=>{
    c.globalCompositeOperation='screen'
    spot(c,p.x,p.y,s*597,s*463,'#ffef97','#ffac4584','#ff992c00')
    spot(c,p.x,p.y,s*465,s*(6+24*power),'#ffffbf','#ffe6889a','#f7933600')
    spot(c,p.x,p.y,s*139,s*187,'#fffefa','#ffeda5','#ff861800')
    for(let i=0;i<29;i++){
      const angle=rand(i+30)*TAU
      const r=s*(141+132*rand(i+300))
      const x=p.x+r*Math.cos(angle),y=p.y+r*Math.sin(angle)
      const q=new Path2D()
      q.moveTo(p.x,p.y)
      q.lineTo(x,y);q.lineTo(p.x+s*39*Math.cos(angle+.304),p.y+s*39*Math.sin(angle+.304))
      q.closePath()
      paint(c,q,'#fff3b741')
    }
    star(c,p.x,p.y,s*(28+41*peak))
  })
}
