import edit from '../../art/riemann/edit.json' with {type:'json'}
import {type C,type Point,ease,mix,paint,pulse,TAU} from '../overture/paint.ts'
import {rand,sat} from '../stage/math.ts'
import {dissolve,halo,line,sparkle} from './light.ts'

export const ports=36
export const begin=edit.cuts.ideas+.36,answer=edit.cuts.ideas+2.25
export const release=edit.cuts.join,launch=edit.cuts.duet-1.45
export const filled=launch-.12

// A single gold loop returns to the hub and starts a faster drawing in
// vermilion. Each draws the parts missing from the other's rose window.
// Paths, particle births and the two stereo tracks all use film seconds.
const petals=[[-3,0,3],[-2,-1,1,2,4,5]]
export function progress(id:number,s:number){
  if(!id&&s<answer)return sat((s-begin)/(answer-begin))
  const u=sat((s-answer)/(release-answer))
  return id?6*(.61*u+.39*u*u):1+2*u
}
function petal(id:number,j:number,u:number,width=1):Point{
  const a=petals[id][j]*TAU/9+(id?-1:1)*(.675*(u-.5)+.079*Math.sin(TAU*u))
  const r=Math.sin(Math.PI*u)*width*(id?163:182)
  return [r*Math.sin(a),-r*Math.cos(a)]
}
export function tip(id:number,s:number):Point{
  if(s>=release){
    // Unspool around one another. The swallows hatch at the same
    // projected point on the glass, 143 units below the spindle.
    const u=ease(release,launch,s),r=93*Math.sin(Math.PI*u)
    const phase=(id?Math.PI:0)+u*TAU*.79
    return [r*Math.cos(phase),143*u+r*Math.sin(phase)]
  }
  const p=progress(id,s),j=Math.min(petals[id].length-1,Math.floor(p))
  return petal(id,j,p-j)
}
function trace(c:C,id:number,s:number){
  const rose=!!id,glow=rose?'rose':'gold'
  const ink=rose?'#ff3227':'#ffba34',hot=rose?'#ffac76':'#fff2a1'
  const p=progress(id,s)
  const start=rose?answer:begin
  if(s<start)return
  const converge=ease(release+.02,launch-.03,s)
  const heat=pulse(s,release,.15)
  dissolve(c,1-converge,()=>{
    c.rotate(converge*1.27)
    c.scale(1-.69*converge,1-.69*converge)
    c.lineJoin='round'
    for(let j=0;j<Math.ceil(p);j++){
      const count=64,portion=Math.min(1,p-j)
      const path=new Path2D()
      path.moveTo(0,0)
      for(let i=1;i<=Math.ceil(count*portion);i++){
        path.lineTo(...petal(id,j,Math.min(i/count,portion)))
      }
      for(const [w,color] of [[26,ink+'13'],[11,ink+'42'],[4,ink],[1.7,hot]] as const)
        paint(c,path,null,w,color)
      for(let i=2;i<40*portion;i+=2){
        const [x,y]=petal(id,j,i/40,.78)
        const r=1.5+1.4*Math.cos(6*s+i)
        line(c,[x,y],[x+.1,y],r+heat*2,hot)
      }
      if(portion>.5){
        const [x,y]=petal(id,j,.5)
        const flash=pulse(p,j+.53,.18)
        halo(c,x,y,34+42*flash,34+42*flash,glow)
        sparkle(c,x,y,14+19*flash+14*heat,.13*s)
      }
    }
  })
  const age=Math.min(.46,s-start),tail=new Path2D()
  for(let j=0;j<=56;j++)tail.lineTo(...tip(id,s-age*(1-j/56)))
  paint(c,tail,null,14,ink+'37')
  paint(c,tail,null,4.6,hot)
  for(let i=Math.floor(s*151);i>(s-age)*151;i--){
    const dt=s-i/151,[x,y]=tip(id,i/151)
    const dx=dt*(rand(i*17)-.5)*154,dy=dt*(rand(i*11)-.5)*176
    const k=(1-dt/.46)*rand(i*33)**2
    if(k>.08){
      halo(c,x+dx,y+dy,k*12,k*12,glow)
      if(i%4===0)sparkle(c,x+dx,y+dy,k*6)
    }
  }
  const [x,y]=tip(id,s)
  halo(c,x,y,79,79,glow)
  halo(c,x,y,41,32,glow)
  sparkle(c,x,y,33,.86*s,rose?'#fff3d9':'#ffffef')
}
export function weave(c:C,s:number){
  if(s<begin-.27||s>=launch+.22)return
  dissolve(c,1-ease(launch-.06,launch+.22,s),()=>{
    c.globalCompositeOperation='screen'
    c.lineCap='round'
    trace(c,0,s);trace(c,1,s)
    const handoff=pulse(s,answer,.16),hit=pulse(s,release,.123)
    const core=34*ease(begin-.27,begin,s)+87*handoff+268*hit
    halo(c,0,0,core,core)
    halo(c,0,0,core*1.51,core*.111,'white')
    sparkle(c,0,0,core*.42,-.2+s*.19)
  })
}

// Sparks jet out of the back of the brass case. Each aperture sends
// out a tight spray and a cloud of slower, smaller grains. Project
// from behind the dial so the armillary rings can occlude the trails.
const grains=34
export const sparks=Array.from({length:ports*grains},(_,i)=>{
  const r=(n:number)=>rand(i*23+n+349)
  const port=Math.floor(i/grains),fast=i%3===0
  const centre=TAU*port/ports+.107*(rand(port+341)-.5)
  const a=centre+(r(1)-.5)*(fast?.035:.19)
  const aim=a-.152+(r(2)-.5)*(fast?.19:.715)
  const speed=(fast?911+1930*r(3):289+1317*r(4)**2)*(.68+.63*rand(port+857))
  const drift=r(5)*2-1
  const hot=r(6)**2
  return {
    x:386*Math.cos(a),y:386*Math.sin(a),
    vx:speed*Math.cos(aim),vy:speed*Math.sin(aim),vz:drift*750,
    drag:2.72+3.04*r(7),delay:.093*r(8)**3,life:.66+.66*r(9),
    radius:(fast?1.63:.81)+2.72*hot,tail:fast?.035+.038*r(10):.004+.018*r(11),
    star:i%9===0,hot,color:r(12)<.21?'#ff9e4d':r(13)<.54?'#ffdf89':'#fff9d8'
  }
})
export const burstEnd=release+Math.max(...sparks.map(p=>p.delay+p.life))
type Grain=typeof sparks[number]
export function trajectory(p:Grain,t:number){
  const d=(1-Math.exp(-p.drag*t))/p.drag
  const z=1/(1-d*p.vz/1290)
  return {x:(p.x+d*p.vx)*z,y:(p.y+d*p.vy+t*t*126)*z,z}
}
export const twinkle=(p:Grain,t:number)=>3.67+1.34*Math.sin(15*t+p.vx)

// The glare behind the sparks, brightest in the middle of the dial.
export function glare(c:C,s:number){
  if(s<release||s>=burstEnd)return
  const heat=Math.exp(-5.3*(s-release))
  if(heat>.002){
    c.save()
    c.globalCompositeOperation='screen'
    const light=c.createRadialGradient(0,0,349,0,0,732)
    light.addColorStop(0,'#fffae4')
    light.addColorStop(.14,'#ffde88fc')
    light.addColorStop(.28,'#ff903f9c')
    light.addColorStop(.6,'#ff701a23')
    light.addColorStop(1,'#ff640000')
    c.globalAlpha=heat
    c.fillStyle=light
    c.fillRect(-732,-732,1464,1464)
    c.restore()
  }
}
// No spark comes nearer to the middle than 221, so none of them can show in the
// opening of the dial. Safari takes many times as long over them inside a clip.
export function burst(c:C,s:number){
  if(s<release||s>=burstEnd)return
  const time=s-release
  c.save()
  c.globalCompositeOperation='screen'
  c.lineCap='round'
  for(const p of sparks){
    const t=time-p.delay
    if(t<=0||t>=p.life)continue
    const {x,y,z}=trajectory(p,t)
    const glow=(1-ease(.24*p.life,p.life,t))*(.7+.3*p.hot)*(.94+.06*Math.cos(15*t+p.vx))
    const size=p.radius*z*(.625+.375*glow)
    const {x:u,y:v}=trajectory(p,Math.max(0,t-p.tail))
    // Taper each hot trail to its position a few frames ago. The
    // trailing point nearly catches up as drag slows the grain.
    if(p.tail>.03){
      const w=size/Math.max(1,Math.hypot(x-u,y-v))
      const nx=(v-y)*w,ny=(x-u)*w
      c.globalAlpha=.28*glow
      c.fillStyle='#ff9839'
      c.beginPath()
      c.moveTo(u,v);c.lineTo(x+nx*1.8,y+ny*1.8);c.lineTo(x-nx*1.8,y-ny*1.8)
      c.fill()
      c.globalAlpha=.86*glow
      c.fillStyle=p.color
      c.beginPath()
      c.moveTo(u,v);c.lineTo(x+nx*.75,y+ny*.75);c.lineTo(x-nx*.75,y-ny*.75)
      c.fill()
    }
    c.globalAlpha=glow
    if(p.hot>.33||p.star)halo(c,x,y,6*size,6*size)
    const tap=p.tail>.03?.913:.62
    line(c,[mix(u,x,tap),mix(v,y,tap)],[x,y],size*1.86,p.color)
    if(p.star)sparkle(c,x,y,size*twinkle(p,t),.56*t)
  }
  c.restore()
}

export function strike(c:C,s:number){
  const dt=s-release
  if(dt<0||dt>filled-release)return
  const hit=Math.exp(-dt*9.1),heat=ease(0,filled-release,dt)
  c.save();c.globalCompositeOperation='screen'
  dissolve(c,hit,()=>{
    halo(c,0,-271,287,237,'white')
    halo(c,0,-271,576,39)
    sparkle(c,0,-271,161)
  })
  if(dt>0&&heat<1){
    for(const direction of [-1,1]){
      const a=direction*heat*Math.PI-Math.PI/2
      const x=271*Math.cos(a),y=271*Math.sin(a)
      dissolve(c,1-heat**5,()=>{
        halo(c,x,y,96,96)
        sparkle(c,x,y,43,a)
      })
    }
  }
  c.restore()
}
