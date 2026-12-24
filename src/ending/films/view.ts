import {Vector3} from 'three'
import type {Frame,View} from '../station.ts'
import {desk,pane,type V3} from './place.ts'

// Seconds, the eye, what it looks at, field of view, roll, how soft the rest
// may get. From the sheet of paper on, places are in the town's own units.
type Key=[t:number,...eye:V3,...at:V3,fov:number,roll:number,blur:number]
// In front of Astra's picture: how far, from which side, how high, and how far
// to the right of it we look, so that its score has room to leave.
function before(t:number,far:number,yaw:number,y:number,right:number,up:number,fov:number,roll:number):Key{
  const [x,,z]=pane.at,c=Math.cos(pane.turn),s=Math.sin(pane.turn)
  return [t,x+Math.sin(yaw)*far,y,z+Math.cos(yaw)*far,x+c*right,up,z-s*right,fov,roll,.22]
}
const hallWide:Key[]=[
  [-1.6,-.35,1.7,3.4,-.35,2.05,-6,41,0,.10],
  [.6,-.30,1.68,3.1,-.30,2.05,-6,41,0,.10],
  [3.0,-.35,1.62,2.6,-.45,1.98,-6,41,0,.12],
  before(4.85,4.25,.27,1.32,.46,1.31,42,.01),
  before(7.4,4.12,.38,1.42,.50,1.32,42,-.006),
  before(10.2,4.2,.52,1.36,.50,1.32,42,-.01),
  [11.4,-.35,1.18,-1.0,-2.5,1.52,-5.6,45,.01,.2],
  [12.7,.75,1.0,1.15,-.85,1.72,-4.3,46,.02,.12],
  [13.7,1.55,.62,-.55,.35,1.75,-3.7,52,.04,.15],
  [14.4,2.0,.62,-1.0,1.75,1.35,-3.1,54,.03,.15],
  [15.3,2.9,1.35,-.45,3.0,.25,-4.0,46,0,.2]
]
const hallTall:Key[]=[
  [-1.6,-1.95,2.0,8.0,-1.95,2.3,-6,58,0,.10],
  [.6,-1.95,1.95,7.6,-1.95,2.3,-6,58,0,.10],
  [3.0,-1.95,1.9,6.9,-1.95,2.1,-6,58,0,.12],
  before(4.85,6.7,.32,1.95,.06,1.0,62,.008),
  before(7.4,6.55,.42,1.85,.06,1.02,62,-.005),
  before(10.2,6.7,.50,1.80,.06,1.05,62,-.008),
  [11.4,-.6,1.4,1.6,-2.9,1.4,-5.6,62,.01,.2],
  [12.7,.1,1.15,3.9,-1.95,1.75,-4.3,62,.02,.12],
  [13.7,.75,.75,2.7,-.45,1.75,-3.7,66,.04,.15],
  [14.4,1.6,.7,1.3,1.1,1.45,-3.1,68,.03,.15],
  [15.3,3.0,1.9,1.0,3.2,.5,-4.0,60,0,.2]
]
const townWide:Key[]=[
  [16.3,0,10.8,34,.6,.1,2.5,38,-.01,.14],
  [17.6,1.2,11.0,32.5,2.2,.3,.6,37,-.015,.14],
  [19.2,2.8,11.8,32.8,2.8,.3,0,37,-.02,.14],
  [20.7,2.7,11.0,32.4,3.0,.9,-.6,37,-.02,.16],
  [21.8,2.2,2.7,15.2,4.6,2.1,-1,46,.02,.25],
  [22.5,4.9,1.45,7.0,6.6,1.6,-2,54,.05,.1],
  [23.1,6.6,1.15,.5,6.9,2.35,-5.5,62,.02,.05],
  [24.0,7.0,1.0,-.9,6.8,2.5,-5.5,62,-.03,.05],
  [24.75,7.5,1.7,.7,7.0,2.6,-4.4,56,-.02,.1],
  [25.5,9.0,4.8,5.6,7.2,4.6,-2.6,40,-.03,.25],
  [27.0,7.0,6.2,17,5.4,4.4,-2.6,38,-.02,.2],
  [28.8,-7,8.4,41,-1.5,7.2,-3,40,0,.12]
]
const townTall:Key[]=[
  [16.3,1.5,17,45,2.4,.4,2.5,54,-.01,.14],
  [17.6,2.6,18.4,43,3.6,1.4,.6,53,-.015,.14],
  [19.2,4.4,18.4,42,4.2,1.8,0,53,-.02,.14],
  [20.7,4.6,17,40,4.6,2.2,-1,53,-.02,.16],
  [21.8,3.4,3.6,17,5,2.6,-1,58,.02,.25],
  [22.5,5.6,1.7,8,6.7,1.8,-2,64,.05,.1],
  [23.1,6.8,1.15,1,6.9,2.9,-5.5,74,.02,.05],
  [24.0,7.0,1.0,-.6,6.9,3.1,-5.5,74,-.03,.05],
  [24.75,7.5,1.8,1.2,7.0,2.8,-4.4,68,-.02,.1],
  [25.5,8.6,5.2,8,7.2,4.8,-2.6,52,-.03,.25],
  [27.0,7.2,7.4,22,6.4,5.4,-2.6,50,-.02,.2],
  [28.8,2,9.4,46,3.4,9.4,-3,54,0,.12]
]
const moved=(keys:Key[]):Key[]=>keys.map(([t,ex,ey,ez,ax,ay,az,...rest])=>{
  const e=new Vector3(ex,ey,ez).applyMatrix4(desk),a=new Vector3(ax,ay,az).applyMatrix4(desk)
  return [t,e.x,e.y,e.z,a.x,a.y,a.z,...rest]
})
const wide=[...hallWide,...moved(townWide)],tall=[...hallTall,...moved(townTall)]

// Through every mark without a stop. Slopes are the mean of both sides.
function flow(keys:Key[],t:number){
  const n=keys.length
  if(t<=keys[0][0])return keys[0]
  if(t>=keys[n-1][0])return keys[n-1]
  let i=1;while(t>=keys[i][0])i++
  const p=keys[i-1],q=keys[i],h=q[0]-p[0],k=(t-p[0])/h
  const slope=(j:number,v:number)=>{
    if(j===0||j===n-1)return 0
    const a=keys[j-1],m=keys[j],c=keys[j+1],u=(m[v]-a[v])/(m[0]-a[0]),w=(c[v]-m[v])/(c[0]-m[0])
    return (u*(c[0]-m[0])+w*(m[0]-a[0]))/(c[0]-a[0])
  }
  const k2=k*k,k3=k2*k
  return p.map((a,v)=>v?(2*k3-3*k2+1)*a+(k3-2*k2+k)*h*slope(i-1,v)+(3*k2-2*k3)*q[v]+(k3-k2)*h*slope(i,v):t) as Key
}
export function camera(f:Pick<Frame,'t'|'w'|'h'>):View{
  const aspect=f.w/f.h,up=aspect<1
  const [,ex,ey,ez,ax,ay,az,fov,roll,blur]=flow(up?tall:wide,f.t)
  // A wider screen keeps the height, a narrower one keeps the width.
  const base=up?9/19.5:16/9,lens=aspect<base||up?2*Math.atan(Math.tan(fov*Math.PI/360)*Math.min(1.25,Math.max(.72,base/aspect)))*180/Math.PI:fov
  const eye=new Vector3(ex,ey,ez),at=new Vector3(ax,ay,az)
  return {position:[ex,Math.max(.12,ey),ez],target:[ax,ay,az],fov:lens,roll,focus:eye.distanceTo(at),blur}
}
