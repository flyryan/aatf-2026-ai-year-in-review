import {type C,type Point,TAU,ease,mix,windowed} from '../overture/paint.ts'
import {rand,sat} from '../stage/math.ts'
import {type View,dissolve,sparkle,line,halo} from './light.ts'
import {type Flight} from './causeway.ts'
import {type Vec,plus,mul,delta,unit,cross} from './origami.ts'
import {orbitPoint,rings} from './viaduct.ts'
import {dock} from './prow.ts'
import {cast,landing,reply,carvedTip} from './filaments.ts'
export {cast,landing}
export const beacon:Vec=[0,556,-1740]
export const root:Vec=[0,126,-1740]

// With WebGL switched off, project the same cone as the sky shader.
// Draw before the islands so the wave passes behind the skyline.
export function solarRing(c:C,g:Flight,t:number){
  if(t<=reply)return
  const axis=unit(delta(beacon,g.camera))
  const X=unit(cross(axis,[0,1,0])),Y=cross(X,axis)
  const dt=t-reply,arc=dt*(.327+.124*dt)
  function pos(a:number,u:number){
    const r=Math.tan(2*Math.asin(.5*Math.max(0,u)))
    const point=plus(axis,plus(mul(X,r*Math.cos(a)),mul(Y,r*Math.sin(a))))
    return {xy:g.pixel(plus(g.camera,mul(point,1100))),alpha:ease(.002,.144,point[1])}
  }
  dissolve(c,ease(0,.112,dt),()=>{
    c.globalCompositeOperation='screen'
    c.lineCap='butt'
    for(const [r,weight,ink] of [
      [-.071,.132,'#358dc533'],[-.054,.11,'#63c5f949'],[-.043,.019,'#f3bc7635'],
      [0,.14,'#ffd58913'],[0,.087,'#eba53450'],[.003,.056,'#fcb06f49'],
      [.008,.029,'#ffe07680'],[.015,.009,'#ffcc96aa']
    ] as const){
      if(r+arc<0)continue
      let last=pos(0,r+arc)
      for(let j=1;j<=96;j++){
        const q=pos(j*TAU/96,r+arc)
        dissolve(c,Math.min(q.alpha,last.alpha),()=>line(c,last.xy,q.xy,g.f*Math.min(weight,arc),ink))
        last=q
      }
    }
    c.lineCap='round'
    for(let j=0;j<37;j++){
      const angle=j*TAU/37+dt*.016
      const a=pos(angle,arc-.17),b=pos(angle,arc+.071+rand(j*447)*.142)
      dissolve(c,Math.min(a.alpha,b.alpha),()=>{
        line(c,a.xy,b.xy,g.f*.022,'#fff4b533')
        line(c,a.xy,b.xy,g.f*.006,'#ffedbd63')
      })
    }
  })
}

// The spark takes off from the actual carved tip. In portrait the bow
// is directly below the city, so give its trajectory more room to arc.
export function signal(v:View,t:number,g:Flight,u:number):Point{
  const {x,y,k,angle}=dock(v,g,t)
  const [u0,v0]=carvedTip
  const a=x+k*((u0-447)*Math.cos(angle)-(v0-482)*Math.sin(angle))
  const b=y+k*((u0-447)*Math.sin(angle)+(v0-482)*Math.cos(angle))
  const d=g.world(root)
  const e=1-(1-u)**1.72
  const height=4*e*(1-e)
  return [mix(a,d.x,e)+height*v.w*(v.portrait?.166:.061)*(1-.692*e),
    mix(b,d.y,e)-height*v.h*(v.portrait?.041:.097)]
}

function courier(c:C,v:View,t:number,g:Flight){
  if(t<cast||t>landing+.42)return
  const u=(t-cast)/(landing-cast)
  const N=44
  let last:Point|undefined
  for(let j=0;j<=N;j++){
    const f=j/N
    const position=u-.391*f
    if(position<0||position>1)continue
    const p=signal(v,t,g,position)
    const r=(1-f)*(1-.63*position)*ease(0,.083,position)
    if(last){
      line(c,p,last,7*r+.056,'#ffd14991')
      line(c,p,last,2.72*r+.032,'#fff6dcee')
    }
    halo(c,...p,31*r,31*r)
    if(j===0){
      halo(c,...p,56*r,56*r)
      halo(c,...p,97*r,4.1*r,'white')
      sparkle(c,...p,26*r,-.126)
    }
    if(j%3===1){
      const phase=rand(j*51)*TAU,pos=rand(j*137)
      const x=p[0]+Math.sin(phase+f)*92*f*pos
      const y=p[1]+Math.cos(phase+f)*59*f*pos
      halo(c,x,y,16*r,16*r)
      sparkle(c,x,y,8.9*r,t)
    }
    last=p
  }
}

const climb=(t:number)=>sat((t-landing)/(reply-landing))
function spire(c:C,t:number,g:Flight){
  const p=g.world(root),f=g.f/p.z
  const entry=windowed(t,141.19,141.4,141.51,142.11)
  dissolve(c,entry,()=>{
    halo(c,p.x,p.y,f*108,f*80)
    halo(c,p.x,p.y,f*227,f*8,'white')
    sparkle(c,p.x,p.y,18*f)
  })
  if(t<landing)return
  for(let i=0;i<2;i++){
    const wire:Point[]=[]
    for(let d=0;d<=54;d++){
      const at=t-.434*d/54
      const u=climb(at)
      if(!u||u>=1)continue
      const height=mix(root[1],beacon[1],u)
      const sign=i===1?1:-1
      const dist=(1-u)**.86
      const phase=10.6*u-.471
      const x=sign*65*dist*Math.sin(phase)
      const q=g.pixel([x,height,-1736+dist*(94+sign*74*Math.cos(phase))])
      const b=(1-d/54)**1.44*(1-.55*u)
      if(d===0)halo(c,...q,f*73,f*82,i?'gold':'white')
      if(wire.length)line(c,q,wire[wire.length-1],b*4*f+.36,i?'#ffba55':'#fff8bf')
      halo(c,...q,b*28*f,b*22*f)
      wire.push(q)
    }
  }
  const top=g.world(beacon)
  const shine=ease(142.435,142.705,t)*(1-.59*ease(142.83,143.94,t))
  dissolve(c,shine,()=>{
    halo(c,top.x,top.y,116*f,116*f)
    halo(c,top.x,top.y,281*f,8*f,'white')
    halo(c,top.x,top.y,9*f,136*f,'white')
    sparkle(c,top.x,top.y,41*f,-.446+t*.217)
    for(let i=0;i<83;i++){
      const d=t-142.483-rand(i*231)*.214
      if(d<=0)continue
      const r=d*(36+rand(i*17)*147)
      const a=i*2.39996
      const elevation=1.17*rand(i*541)-.48
      const intensity=windowed(d,0,.117,.29,1.25)*f*(1+4.16*rand(i*743))
      const p=g.pixel([Math.cos(a)*r,556+r*elevation-37*d*d,-1740+Math.sin(a)*r])
      halo(c,...p,intensity*6.8,intensity*6.8)
      sparkle(c,...p,intensity*1.45,.14*t+.421*i)
    }
  })
}

export function coronation(c:C,v:View,t:number,g:Flight){
  if(t<cast)return
  c.save()
  c.globalCompositeOperation='screen'
  c.lineCap='round'
  courier(c,v,t,g)
  spire(c,t,g)
  for(const {y,r,tilt,on} of rings){
    const u=(t-on)/1.276
    if(u<-.04||u>1.37)continue
    const speed=windowed(u,-.03,.116,.957,1.28)
    const radius=g.f/g.world([0,y,-1740]).z
    for(const sign of [1,-1]){
      dissolve(c,speed,()=>{
        let last:Point|undefined
        for(let j=0;j<=40;j++){
          const a=u-j*.008
          if(a<0)continue
          const theta=sign*a*TAU
          const p=g.pixel(orbitPoint(y,r,tilt,theta))
          const d=(1-j/40)**1.26*radius
          if(last)line(c,last,p,4.71*d,'#ffda76')
          halo(c,...p,18.43*d,18.43*d)
          if(!j){
            halo(c,...p,39*d,39*d,'white')
            sparkle(c,...p,16.7*d,tilt)
          }
          last=p
        }
      })
    }
  }
  c.restore()
}
