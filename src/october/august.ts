import {type C,type Point,ease,mix,oval,spot,TAU,windowed} from '../overture/paint.ts'
import {alpha,at,star} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {type Camera,crown,deskCamera,point} from './cupola.ts'

// Each mark on the August report releases one light. Track the paper's
// actual skew, then let the sparks lead Skunky's eyes up to the skylight.
export const seals=Array.from({length:10},(_,i)=>{
  const x=32+(i%5)*24,y=88+Math.floor(i/5)*39
  const a=-.044,u=x*Math.cos(a)-y*Math.sin(a),v=x*Math.sin(a)+y*Math.cos(a)-34
  return {x,y,i,inked:20.79+i*.253,rise:23.52+i*.081,arrive:27.72+i*.051,
    origin:[555+u-.493*v,568+.121*u+.376*v] as Point}
})
type Seal=typeof seals[number]
export function spark(cam:Camera,seal:Seal,t:number):Point{
  const {w,h,k}=cam
  const {i,rise,origin,arrive}=seal
  const u=ease(rise,arrive,t)
  const join=ease(25.1+i*.029,26.52+i*.03,t)
  const d=deskCamera(w,h,Math.min(t,26.9))
  const [x,y]=at(d,...origin)
  const r=travel(u,[[0,0],[.25,.03],[.48,.104],[.693,.164],[.86,.139],[1,0]])*k
  const theta=i*TAU/10+u*5.8+.53*Math.sin(3*i)*u
  const distance=travel(u,[[0,0],[.2,.19],[.43,.59],[.66,.94],[1,1]])*k
  const left=travel(u,[[0,0],[.237,.154],[.488,.174],[.61,.076],[1,0]])*k
  // The camera overtakes the balcony. The lights spiral up into real
  // depth and disappear through the open centre of the iris.
  const [a,b]=point(cam.project(0,crown*travel(u,[[0,.12],[.5,.24],[.74,.39],[.9,.69],[1,1]]),0))
  return [mix(x-left,a,join)+r*Math.sin(theta),mix(y-distance,b,join)+r*.62*Math.cos(theta)]
}
export function lookUp(c:C,cam:Camera,t:number){
  if(t<seals[0].rise||t>seals.at(-1)!.arrive+.22)return
  c.save()
  c.globalCompositeOperation='lighter'
  for(const seal of seals){
    const {rise,arrive,i}=seal
    const alive=windowed(t,rise,rise+.21,arrive-.147,arrive+.174)
    if(!alive)continue
    const size=cam.k*(.0124+.0041*Math.sin(4*t+i))*(1-.38*ease(26.1,arrive,t))
    alpha(c,alive,()=>{
      const [x,y]=spark(cam,seal,t)
      for(let j=6;j>0;j--){
        const [a,b]=spark(cam,seal,t-j*.038)
        const q=(7-j)/7
        oval(c,a,b,size*.145*q,size*.145*q,'#ffe596cc')
      }
      spot(c,x,y,4.5*size,4.5*size,'#ffd687a5','#ffaf3b3c','#f4781800')
      star(c,x,y,size)
    })
  }
  c.restore()
}
