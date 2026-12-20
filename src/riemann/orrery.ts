import {type C,type Point,TAU,tint,stops,oval,paint,ease,pulse} from '../overture/paint.ts'
import {dissolve,halo,line,sparkle} from './light.ts'

// On the first pass a piece of the gold trail catches in the little
// model of Saturn atop the tower. On the way back the second bird flies
// straight through the mobile. These are seconds, in the sound edit too.
export const catchLight=54.084
export const releaseLight=59.805
export const axle:Point=[-5.5,140]

type Orbit={radius:number,theta:number,phase:number,slope:number,diameter:number,colour:string[]}
const rings:Orbit[]=[
  {radius:152,theta:-.568,phase:2.73,slope:1.18,diameter:31,colour:['#fffbd7','#faca7a','#c17644','#783434','#1f1823']},
  {radius:108,theta:.425,phase:-.42,slope:1.17,diameter:20,colour:['#d4fffb','#87ccc7','#347888','#173064','#120e27']},
  {radius:71,theta:-1.463,phase:-1.73,slope:.926,diameter:12,colour:['#fff','#ffdfa7','#d69969','#8b4827','#2d121c']}
]
export function unfolding(t:number){
  const age=t-catchLight
  const bloom=ease(0,.84,age)
  const motion=Math.max(0,age)+.78*ease(.04,1.33,age)+.59*ease(releaseLight,releaseLight+1.06,t)
  const beat=pulse(t,catchLight+.058,.145)+.82*pulse(t,releaseLight+.106,.263)
  return {bloom,motion,beat}
}
// Rotate about inclined axes in camera space. z is also used for the
// draw order so the planets pass behind the actual painted spindle.
export function clockwork(t:number,i:number){
  const {motion,bloom}=unfolding(t)
  const {radius,phase,slope,theta,diameter,colour}=rings[i]
  const a=phase+motion*(.702+.63*i)
  const spin=theta+.106*Math.sin(.72*motion+i*.426)
  const ci=Math.cos(slope),si=Math.sin(slope),u=Math.cos(spin),v=Math.sin(spin)
  const r=radius*bloom
  const project=(angle:number)=>{
    const dx=r*Math.cos(angle),dy=r*Math.sin(angle)
    const z=dy*si,k=903/(903+z)
    return {x:k*(dx*u-dy*ci*v),y:k*(dx*v+dy*ci*u),z,k}
  }
  const here=project(a)
  return {project,a,here,size:.5*diameter*bloom*here.k,colour}
}

function planet(c:C,i:number,orbit:ReturnType<typeof clockwork>,t:number){
  const {here:{x,y},size:r,colour}=orbit
  c.save();c.translate(x,y)
  const ring=(start:number)=>{
    c.save();c.rotate(-.43)
    const path=new Path2D()
    path.ellipse(0,0,r*1.87,r*.51,0,start,start+Math.PI)
    paint(c,path,null,.28*r,'#683a24')
    paint(c,path,null,.16*r,'#ffe0a6')
    c.restore()
  }
  if(i===0)ring(Math.PI)
  const d=Math.hypot(x,y)||1
  const l=-x*r*.58/d,k=-y*r*.58/d
  const g=stops(c.createRadialGradient(l,k,r*.03,l*.78,k*.78,r*1.48),colour)
  oval(c,0,0,r,r,g,0,r*.089,'#ffefba')
  c.save();c.globalCompositeOperation='screen'
  halo(c,l,k,r*.71,r*.71,i===1?'cyan':'white')
  if(i===0)sparkle(c,l,k,r*.61,.2*t)
  c.restore()
  if(i===0)ring(0)
  c.restore()
}
export function mobile(c:C,t:number,front:boolean){
  if(t<=catchLight)return
  const {beat,bloom}=unfolding(t)
  const gain=ease(0,.37,bloom)
  if(gain<.002)return
  c.save();c.translate(...axle)
  const orbits=rings.map((_,i)=>clockwork(t,i))
  dissolve(c,gain,()=>{
    for(const [i,o] of orbits.entries()){
      const path=new Path2D()
      const start=front?Math.PI:0
      for(let a=0;a<=56;a++){
        const {x,y}=o.project(start+Math.PI*a/56)
        if(a)path.lineTo(x,y)
        else path.moveTo(x,y)
      }
      const thick=3.45-.56*i
      paint(c,path,null,thick,tint(c,-144,0,111,0,'#ffc763','#8f5021','#fff7c7','#8c5127','#e49d5d'))
      paint(c,path,null,thick*.4,'#ffeeb9')
      c.save();c.globalCompositeOperation='screen'
      for(let j=1;j<=34;j++){
        const part=j/34
        const {x,y,z,k}=o.project(o.a-part*.87)
        if(front!==(z<0))continue
        dissolve(c,(1-part)*.34,()=>halo(c,x,y,k*9,k*9,i===1?'cyan':'gold'))
      }
      for(let j=1;j<18;j++){
        const {x,y,k}=o.project(start+TAU*j/36)
        oval(c,x,y,k*1.4,k*1.4,'#fff9d8')
      }
      c.restore()
    }
    const sorted=orbits.map((o,i)=>({o,i})).sort((a,b)=>b.o.here.z-a.o.here.z)
    for(const {o,i} of sorted)if(front===(o.here.z<0))planet(c,i,o,t)
    if(!front)return
    const r=12+beat*9.5+Math.sin(t*5)
    c.globalCompositeOperation='screen'
    halo(c,0,0,r*6.88,r*6.88)
    halo(c,0,0,r*3.68,r*3.68,'white')
    sparkle(c,0,0,r*1.2,t*.63)
  })
  c.restore()
}

export function skylights(c:C,t:number){
  if(t<catchLight)return
  const {beat}=unfolding(t)
  c.save();c.translate(...axle)
  c.globalCompositeOperation='screen'
  // Follow the mast down to the lantern room. The three openings and
  // the angle of the primary lens are in the dome's native coordinates.
  const travel=ease(0,.392,t-catchLight),tip=travel*163
  dissolve(c,travel*(1-ease(.44,1,t-catchLight)),()=>{
    line(c,[0,0],[0,tip],3.3,'#ffe799')
    halo(c,0,tip,27,42)
    sparkle(c,0,tip,17)
  })
  dissolve(c,ease(.336,.577,t-catchLight)*.95,()=>{
    const room=tint(c,0,149,0,175,'#ff9d40','#fffec7','#ffbd69')
    paint(c,'M-21 179 L-21 157 Q-19 143 -14 154 L-14 177 Z M-6 175 L-6 158 C-5 147 5 146 6 158 L6 175 Z M14 178 L14 156 Q20 143 21 159 L21 178 Z',room)
    halo(c,0,164,72,51)
    halo(c,0,161,139,77)
  })
  const bounce=pulse(t,54.688,.161)+pulse(t,59.923,.201)
  dissolve(c,.2*ease(.5,.95,t-catchLight)+bounce,()=>{
    c.translate(201,178);c.rotate(-.527)
    oval(c,0,0,15.6,28.4,tint(c,-16,0,16,0,'#6fc5fa','#fff0bd','#ffa05d'))
    halo(c,0,0,79,79,'cyan')
    sparkle(c,-4,-6,51*bounce)
  })
  dissolve(c,beat*.7,()=>{
    halo(c,0,0,241,26,'white')
    halo(c,0,0,183,101)
  })
  c.restore()
}
