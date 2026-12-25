import {type C,type Point,TAU,ease,mix,pulse,spot,oval,tint} from '../../overture/paint.ts'
import {at,view} from '../../august/stage.ts'
import {shot,lens,dolly} from '../../march/camera.ts'
import {atRest} from '../../march/windmill.ts'
import {position} from '../../windmill/film.ts'
import {game} from '../../windmill/draw.ts'
import {tower,marbleLens} from '../../windmill/geometry.ts'
import {filament} from '../../july/frame.ts'
import {track,dissolve,portrait,rand,halo,sparkle,shine,focus,screw,line,metal} from './stage.ts'
import {hit} from './timing.ts'
import type {Shot} from '../art.ts'
import {whole} from '../../stage/whole.ts'

// The glass fills the outgoing ring. Pull back to the *same* framing as
// September's last shot before the audience is asked to follow the cursor.
export function finalView(w:number,h:number,t:number){
  const p=portrait(w,h),a=w/h
  const wait=view(w,h,700,227,872,509,.689,.493,.629)
  const {x,y}=marbleLens(position('november',hit.roll-.1))
  const close=shot(w,h,x,y,p?Math.max(62,a*126):Math.max(109,a*69),p?.5:.71,p?.631:.502)
  if(t<81.81)return dolly(close,wait,x,y,ease(80.28,81.81,t))
  if(t<=82.15)return wait
  // On a square tablet the headline extends above the tower. Hold the
  // rotor axis at the same height as on a phone as the bridge approaches.
  const roll=p?shot(w,h,833,132,Math.max(216,333*a),.5,.488):
    shot(w,h,833,192,Math.max(359,243*a),.702,.505)
  if(t<84.57)return dolly(wait,roll,833,221,ease(82.15,83.98,t))
  const age=t-hit.land
  const span=track(age,[[-.68,1.18],[1.15,1.077,-.038],[3.52,1.016,-.042],[4.74,.886,-.071],[6.05,.73]])
  const rise=ease(2.43,4.82,age)
  const cx=tower.x-14*(1-rise),cy=mix(161,132,rise)
  const sails=shot(w,h,cx,cy,(p?Math.max(210,336*a):Math.max(337,212*a))*span,
    p?.5:.711,p?.618:.492)
  const frame=dolly(roll,sails,tower.x,158,ease(84.57,86.89,t))
  if(t<=90.08)return frame
  const target=focus(w,h)
  const shaft=shot(w,h,...axle,41*w/target.span,target.x/w,target.y/h)
  return dolly(frame,shaft,...axle,ease(90.08,91.27,t))
}

export function lensOfGlass(w:number,h:number,t:number){
  const view=finalView(w,h,t)
  const {x,y,r}=marbleLens(position('november',t))
  const [u,v]=at(view,x,y)
  return {x:u,y:v,r:r*w/view.width}
}

// Project the axle through January's front elevation and hold the light
// on one lattice joint for a complete revolution.
export function sailPhase(age:number){
  const t=Math.max(0,age)
  return -atRest+1.47*(t-.43*(1-Math.exp(-t/.43)))
}
export function vane(age:number,d=6.34,q=.57):Point{
  return sailPoint(sailPhase(age),d,q)
}
function sailPoint(angle:number,d:number,q:number):Point{
  const deep=2.93+q*.19
  const k=tower.k*412/(43-deep)
  const x=d*Math.cos(angle)+q*Math.sin(angle)
  const y=d*Math.sin(angle)-q*Math.cos(angle)
  return [tower.x+k*x,tower.y+k*(y-8.87+.17*deep)]
}

// The cap projects 0.12 units in front of the base of the four spars.
const capZ=2.93+.12
const axle:Point=[tower.x,tower.y+tower.k*412/(43-capZ)*(.17*capZ-8.87)]
const bearingRadius=9.6*.042*tower.k*412/(43-2.93)

export function bearing(w:number,h:number,t:number){
  const frame=finalView(w,h,t)
  const [x,y]=at(frame,...axle)
  const radius=bearingRadius*frame.w/frame.width
  const u=ease(90.31,91.32,t)
  const r=radius+Math.hypot(w,h)*u**2.65
  return {x,y,r,u}
}

// The camera passes the brass bearing. Its outer race still turns with
// the sails while the engraving on the fixed inner sleeve catches light.
export function throughAxle(c:C,b:C,t:number,w:number,h:number){
  const {x,y,r,u}=bearing(w,h,t)
  const a=sailPhase(t-hit.land)
  const inner=100*ease(0,.22,u)+55
  c.save()
  c.translate(x,y)
  c.scale(r/200,r/200)
  const metalFace=tint(c,-124,-177,91,192,...metal)
  const burnished=tint(c,-114,-136,143,127,'#522a1c','#b76527','#ffd47b','#874527','#3d241d','#271814')
  const center=new Path2D()
  center.arc(0,0,inner,0,TAU)
  dissolve(c,ease(0,.036,u),()=>{
    oval(c,0,4,219,220,'#1b0e1080')
    oval(c,0,0,204,204,'#251316',0,7,'#120e12')
    oval(c,0,0,199,199,metalFace,0,2,'#deaa67')
    oval(c,0,0,190,190,burnished,0,2,'#522a1c')
    oval(c,0,0,171,171,metalFace,0,3,'#362019')
    c.save()
    c.rotate(a)
    for(let i=0;i<96;i++){
      c.rotate(TAU/96)
      if(i%12===0)screw(c,0,-180.6,7.16)
      else line(c,[0,-189],[0,i%3?-185:-176],i%3?.84:1.67,'#492417')
    }
    c.restore()
    oval(c,0,0,inner+10,inner+10,burnished,0,3,'#5f341e')
    oval(c,0,0,inner+4,inner+4,'#081723',0,1.71,'#f0b766')
    c.save()
    c.clip(center)
    c.drawImage(b.canvas,-200*x/r,-200*y/r,200*w/r,200*h/r)
    const lens=c.createRadialGradient(0,0,inner*.39,0,0,inner)
    lens.addColorStop(0,'#030f1e00')
    lens.addColorStop(.86,'#0c172035')
    lens.addColorStop(1,'#060d1be8')
    dissolve(c,1-ease(.8,1,u),()=>{c.fillStyle=lens;c.fill(center)})
    c.restore()
    shine(c,197*Math.cos(a),197*Math.sin(a),73,.86,a)
    shine(c,-149,-98,51,.68)
  })
  c.restore()
}

// With the lamp inside the tower, its two panes disappear behind the
// passing frame. In this elevation only the downward sail can cross them.
function litWindows(c:C,age:number){
  const quarter=TAU/4
  const angle=quarter+(sailPhase(age)+quarter/2)%quarter-quarter/2
  c.save()
  if(Math.abs(angle-quarter)<.6){
    const exclude=(bars:number[][])=>{
      c.beginPath()
      c.rect(855,136,38,65)
      for(const [d,q,end,s] of bars){
        c.moveTo(...sailPoint(angle,d,q))
        c.lineTo(...sailPoint(angle,end,q))
        c.lineTo(...sailPoint(angle,end,s))
        c.lineTo(...sailPoint(angle,d,s))
        c.closePath()
      }
      c.clip('evenodd')
    }
    exclude([[.7,-.34,6.49,.14],[.895,.51,6.56,.62],[.92,.99,6.56,1.13]])
    exclude(Array.from({length:13},(_,i)=>{
      const d=.98+i*.455
      return [d-.012,.11,d+.091,1.11]
    }))
  }
  for(const [i,y] of [181.6,157.4].entries()){
    const lit=ease(.13+i*.11,.33+i*.11,age)
    dissolve(c,lit*(.89+.11*Math.sin(age*6+i)),()=>{
      spot(c,874,y,14,13,'#ffde83af','#ff9c1642','#ff7c0000')
      const glow=tint(c,0,y-3,0,y+3,'#ffab3d','#fff5ae','#ffd651')
      for(const side of [-1,1]){
        const x=874+side*1.08
        c.beginPath()
        c.roundRect(x-.76,y-3.31,1.52,6.53,[.83,.83,0,0])
        c.fillStyle=glow;c.fill()
      }
    })
  }
  c.restore()
}

function lightMill(c:C,age:number){
  if(age<=0)return
  const awake=ease(.02,.36,age),end=1-ease(5.2,5.89,age)
  const rush=ease(.02,.54,age)
  c.save()
  c.globalCompositeOperation='screen'
  if(rush<1){
    const from:Point=[862,245]
    const path=(u:number):Point=>[mix(from[0],axle[0],Math.sqrt(u)),mix(from[1],axle[1],u)]
    filament(c,path,Math.max(0,rush-.36),rush,'#fff9be',1.04)
    halo(c,...path(rush),15,15)
  }
  litWindows(c,age)
  whole(c)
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
    whole(c)
    const pull=ease(4.704,5.099,age)
    const bright=ease(.48,.67,age)*(1-pull)
    shine(c,...tip,14+15*glow,bright,.13)
    whole(c)
    if(pull>0){
      const pt=(u:number)=>vane(age,6.34*(1-u),.57*(1-u))
      filament(c,pt,Math.max(0,pull-.44),pull,'#ffce6c',1.26)
      shine(c,...pt(pull),14+6*pull,1-ease(5.14,5.29,age),-.17)
      whole(c)
    }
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
  c.save()
  c.imageSmoothingQuality='medium'
  const state=game(c,f,{board:a.board,plaster:a.plaster},'november',t,low)
  whole(c)
  lens(c,f)
  lightMill(c,state.finish)
  c.restore()
  whole(c)
}
