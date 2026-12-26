import {Vector3} from 'three'
import type {Frame,View} from '../station.ts'
import {desk,pane,type V3} from './place.ts'
import {front,measure,raised} from './layout.ts'
import {smooth} from '../../stage/math.ts'
import {upright} from '../shape.ts'

// Seconds, the eye, what it looks at, field of view, roll, how soft the rest
// may get. From the sheet of paper on, places are in the town's own units.
type Key=[t:number,...eye:V3,...at:V3,fov:number,roll:number,blur:number]
// In front of Astra's page: how far, from which side, how high, and how far to the
// right of the pane's middle and how high we look.
function before(t:number,far:number,yaw:number,y:number,right:number,up:number,fov:number,roll:number):Key{
  const [px,,pz]=pane.at,c=Math.cos(pane.turn),s=Math.sin(pane.turn),x=px+c*right,z=pz-s*right
  return [t,x+Math.sin(yaw)*far,y,z+Math.cos(yaw)*far,x,up,z,fov,roll,.05]
}
const w=measure(false),h=measure(true),lifted=raised(13,false),high=raised(13,true)
const hallWide:Key[]=[
  [-1.6,-.35,1.7,3.4,-.35,2.05,-6,41,0,.10],
  [.6,-.30,1.68,3.1,-.30,2.05,-6,41,0,.10],
  [3.0,-.35,1.62,2.6,-.45,1.98,-6,41,0,.12],
  before(5.6,5.65,.36,1.75,w.middle+.86,w.height+.02,42,.004),
  before(5.9,5.6,.37,1.76,w.middle+.86,w.height+.02,42,.003),
  before(8.6,5.45,.43,1.80,w.middle+.88,w.height,42,-.002),
  before(11.9,5.35,.48,1.78,w.middle+.86,w.height,42,-.004),
  before(12.3,5.35,.485,1.76,w.middle+.84,w.height,42,-.004),
  [13.3,.25,1.4,-1.0,-2.0,1.52+lifted*.8,-5.6,45,.01,.2],
  [14.4,.85,1.0,1.10,-.85,1.90,-4.3,47,.02,.12],
  [15.3,1.55,.62,-.55,.35,1.75,-3.7,52,.04,.15],
  [16.0,2.0,.62,-1.0,1.75,1.35,-3.1,54,.03,.15],
  [16.9,2.9,1.35,-.45,3.0,.25,-4.0,46,0,.2]
]
const hallTall:Key[]=[
  [-1.6,-1.95,2.0,8.0,-1.95,2.3,-6,58,0,.10],
  [.6,-1.95,1.95,7.6,-1.95,2.3,-6,58,0,.10],
  [3.0,-1.95,1.9,6.9,-1.95,2.1,-6,58,0,.12],
  before(5.8,8.2,.37,3.3,h.middle,h.height+.40,62,.002),
  before(6.1,8.15,.375,3.32,h.middle,h.height+.40,62,.002),
  before(8.8,8.0,.42,3.4,h.middle,h.height+.42,62,-.002),
  before(11.9,7.95,.46,3.4,h.middle,h.height+.42,62,-.003),
  before(12.3,7.95,.465,3.38,h.middle,h.height+.40,62,-.003),
  [13.3,-1.2,2.3,2.0,-2.6,1.2+high*.72,-5.6,62,.01,.2],
  [14.4,-.1,1.5,3.9,-1.7,2.9,-4.3,62,.02,.12],
  [15.3,.75,.75,2.7,-.45,1.75,-3.7,66,.04,.15],
  [16.0,1.6,.7,1.3,1.1,1.45,-3.1,68,.03,.15],
  [16.9,3.0,1.9,1.0,3.2,.5,-4.0,60,0,.2]
]
// Before Claude's window: always the same look, with hardly a movement in it.
type Look={eye:V3,at:V3,fov:number}
const wideAt=front.wide,tallAt=front.tall
const drift=({eye:[x,y,z],at:[a,b,c],fov}:Look,dx:number,dy:number,dz:number)=>[x+dx,y+dy,z+dz,a+dx*.6,b+dy*.6,c,fov] as const
const townWide:Key[]=[
  [17.9,...drift(wideAt,-.16,-.06,.35),.003,.05],
  [18.2,...drift(wideAt,-.14,-.05,.30),.003,.05],
  [21.5,...drift(wideAt,.02,0,0),0,.05],
  [24.8,...drift(wideAt,.15,.04,-.25),-.002,.05],
  [25.1,...drift(wideAt,.16,.04,-.28),-.002,.05],
  [26.2,-10.4,8.6,27.5,3.7,2.8,2.4,41,0,.10],
  [28.2,-10.8,8.2,27,4.1,2.8,2.4,41,0,.10],
  [30.2,-9.6,7.6,27.4,4.4,2.7,2.4,41,0,.10],
  [31.4,2.2,2.7,15.2,4.6,2.1,-1,46,.02,.25],
  [32.1,4.9,1.45,7.0,6.6,1.6,-2,54,.05,.1],
  [32.7,6.6,1.15,.5,6.9,2.35,-5.5,62,.02,.05],
  [33.6,7.0,1.0,-.9,6.8,2.5,-5.5,62,-.03,.05],
  [34.35,7.5,1.7,.7,7.0,2.6,-4.4,56,-.02,.1],
  [35.1,9.0,4.8,5.6,7.2,4.6,-2.6,40,-.03,.25],
  [36.6,7.0,6.2,17,5.4,4.4,-2.6,38,-.02,.2],
  [38.4,-7,8.4,41,-1.5,7.2,-3,40,0,.12]
]
const townTall:Key[]=[
  [17.9,...drift(tallAt,-.10,-.06,.4),.002,.05],
  [18.2,...drift(tallAt,-.09,-.05,.35),.002,.05],
  [21.5,...drift(tallAt,0,0,0),0,.05],
  [24.8,...drift(tallAt,.10,.04,-.25),-.002,.05],
  [25.1,...drift(tallAt,.11,.04,-.28),-.002,.05],
  [26.2,-9,13.4,34,3.0,7.2,2.4,56,0,.10],
  [28.2,-9.4,13,33.6,3.2,7.2,2.4,56,0,.10],
  [30.2,-8,12.2,34,3.4,7,2.4,56,0,.10],
  [31.4,.3,3.4,15.8,4.6,2.6,-1,58,.02,.25],
  [32.1,5.6,1.7,8,6.7,1.8,-2,64,.05,.1],
  [32.7,6.8,1.15,1,6.9,2.9,-5.5,74,.02,.05],
  [33.6,7.0,1.0,-.6,6.9,3.1,-5.5,74,-.03,.05],
  [34.35,7.5,1.8,1.2,7.0,2.8,-4.4,68,-.02,.1],
  [35.1,8.6,5.2,8,7.2,4.8,-2.6,52,-.03,.25],
  [36.6,7.2,7.4,22,6.4,5.4,-2.6,50,-.02,.2],
  [38.4,2,9.4,46,3.4,9.4,-3,54,0,.12]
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
// A page has to be in the picture whole, on 4:3 as well and where a tablet is held upright.
const whole=(t:number)=>smooth(4,5.6,t)*(1-smooth(30.4,31.4,t))
export function camera(f:Pick<Frame,'t'|'w'|'h'>):View{
  const aspect=f.w/f.h,up=upright(aspect)
  const [,ex,ey,ez,ax,ay,az,fov,roll,blur]=flow(up?tall:wide,f.t)
  // A wider screen keeps the height, a narrower one keeps the width.
  const base=up?9/19.5:16/9,lens=aspect<base||up?2*Math.atan(Math.tan(fov*Math.PI/360)*Math.min(up?1.25:1.25+.0834*whole(f.t),Math.max(up?.72+.28*whole(f.t):.72,base/aspect)))*180/Math.PI:fov
  const eye=new Vector3(ex,ey,ez),at=new Vector3(ax,ay,az)
  return {position:[ex,Math.max(.12,ey),ez],target:[ax,ay,az],fov:lens,roll,focus:eye.distanceTo(at),blur}
}
