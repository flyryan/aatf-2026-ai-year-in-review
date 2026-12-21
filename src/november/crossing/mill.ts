import {type C,type Point,ease,mix,pulse,spot,oval} from '../../overture/paint.ts'
import {at,view} from '../../august/stage.ts'
import {shot,lens,dolly} from '../../march/camera.ts'
import {atRest} from '../../march/windmill.ts'
import {position} from '../../windmill/film.ts'
import {game} from '../../windmill/draw.ts'
import {tower,marbleLens} from '../../windmill/geometry.ts'
import {filament} from '../../july/frame.ts'
import {track,dissolve,portrait,rand,halo,sparkle,shine} from './stage.ts'
import {hit} from './timing.ts'
import type {Shot} from '../art.ts'

// The glass fills the outgoing ring. Pull back to the *same* framing as
// September's last shot before the audience is asked to follow the cursor.
export function finalView(w:number,h:number,t:number){
  const p=portrait(w,h),a=w/h
  const wait=view(w,h,700,227,872,509,.689,.493,.629)
  const {x,y}=marbleLens(position('november',hit.roll-.1))
  const close=shot(w,h,x,y,p?Math.max(62,a*126):Math.max(109,a*69),p?.5:.71,p?.631:.502)
  if(t<81.81)return dolly(close,wait,x,y,ease(80.28,81.81,t))
  if(t<=82.15)return wait
  const roll=shot(w,h,833,p?212:192,p?Math.max(216,304*a):Math.max(359,243*a),p?.5:.702,p?.649:.505)
  if(t<84.57)return dolly(wait,roll,833,221,ease(82.15,83.98,t))
  const age=t-hit.land
  const span=track(age,[[-.68,1.18],[1.15,1.077,-.038],[3.52,1.016,-.042],[4.74,.886,-.071],[6.05,.73]])
  const rise=ease(2.43,4.82,age)
  const cx=tower.x-14*(1-rise),cy=mix(161,132,rise)
  const sails=shot(w,h,cx,cy,(p?Math.max(210,336*a):Math.max(337,212*a))*span,
    p?.5:.711,p?.618:.492)
  return dolly(roll,sails,tower.x,158,ease(84.57,86.89,t))
}

export function lensOfGlass(w:number,h:number,t:number){
  const view=finalView(w,h,t)
  const {x,y,r}=marbleLens(position('november',t))
  const [u,v]=at(view,x,y)
  return {x:u,y:v,r:r*w/view.width}
}

// January's front elevation projects the actual axle, not the centre of
// the roof. Keep the light on one lattice joint for a complete revolution.
export function sailPhase(age:number){
  const t=Math.max(0,age)
  return -atRest+1.47*(t-.43*(1-Math.exp(-t/.43)))
}
export function vane(age:number,d=6.34,q=.57):Point{
  const deep=2.93+q*.19,angle=sailPhase(age)
  const k=tower.k*412/(43-deep)
  const x=d*Math.cos(angle)+q*Math.sin(angle)
  const y=d*Math.sin(angle)-q*Math.cos(angle)
  return [tower.x+k*x,tower.y+k*(y-8.87+.17*deep)]
}

function lightMill(c:C,age:number){
  if(age<=0)return
  const awake=ease(.02,.36,age),end=1-ease(5.2,5.89,age)
  const rush=ease(.02,.54,age)
  const axle=vane(0,0,0)
  c.save()
  c.globalCompositeOperation='screen'
  if(rush<1){
    const from:Point=[862,245]
    const path=(u:number):Point=>[mix(from[0],axle[0],Math.sqrt(u)),mix(from[1],axle[1],u)]
    filament(c,path,Math.max(0,rush-.36),rush,'#fff9be',1.04)
    halo(c,...path(rush),15,15)
  }
  for(const [i,y] of [180.7,156.5].entries()){
    const lit=ease(.13+i*.11,.33+i*.11,age)
    dissolve(c,lit*(.89+.11*Math.sin(age*6+i)),()=>{
      spot(c,874,y,18,16,'#ffde83a8','#ff9c162e','#ff7c0000')
      oval(c,874,y,2.1,3.28,'#ffdf83')
    })
  }
  dissolve(c,awake*end,()=>{
    const tip=vane(age)
    const glow=pulse(age,.53,.27)+pulse(age,4.704,.18)
    if(age<.64){
      const light=ease(.24,.64,age)
      const pt=(u:number)=>vane(age,6.34*u,.57*u)
      filament(c,pt,Math.max(0,light-.37),light,'#fff4af',1.32)
      halo(c,...pt(light),17,17)
    }
    shine(c,...axle,21,.42+.38*glow)
    const bright=ease(.48,.67,age)
    shine(c,...tip,14+15*glow,bright,.13)
    // Dust catches on the moving sail, leaves along its tangent, and falls.
    for(let i=0;i<39;i++){
      const q=(age*1.1+rand(12*i))%1
      const birth=age-q*.91
      if(birth<.6)continue
      const [x,y]=vane(birth),theta=sailPhase(birth)
      const spread=(rand(i*27)-.5)*9*q,step=q*(13+rand(i*39)*28)
      const px=x-step*Math.sin(theta)+spread
      const py=y+step*Math.cos(theta)+15*q*q+spread
      const s=1.54*rand(827*i)*Math.sin(Math.PI*q)
      halo(c,px,py,s*3,s*3)
      sparkle(c,px,py,s*2,theta)
    }
  })
  c.restore()
}

export const mill:Shot=(c,w,h,time,a,low)=>{
  const t=low?hit.land+2.4:time
  const f=finalView(w,h,t)
  const state=game(c,f,{board:a.board,plaster:a.plaster},'november',t,low)
  c.save()
  lens(c,f)
  lightMill(c,state.finish)
  c.restore()
}
