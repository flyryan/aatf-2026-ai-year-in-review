import {ease,mix,windowed} from '../overture/paint.ts'
import {type Frame,portrait,at as pixel} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {type Mark} from './cupola.ts'
import {width,height} from './bindings.ts'
import {room} from './studio.ts'
import {at as cue,stageAt} from './timing.ts'

// The folder lands on the painted desk. Its last page lifts off the stack of
// papers and curves into the meadow camera.
export const delay=stageAt.eth+cue.genie-cue.eth-stageAt.genie
export function desk(w:number,h:number,t:number){
  const zoom=travel(t,[[182.74,1.18],[184.28,1],[185.31,1.035],[187.91,1.19]])
  return room(w,h,609,421+36*ease(184.98,187.44,t),649,556,zoom,.705,.503,.623)
}
// The painted desk has one camera. Its edges run to two vanishing points on the
// horizon at y=350, which puts the lens 1100 units away. Lengths are counted in
// heights of that lens over the desk, x to the right, y down (the desk is y=1)
// and z away from us.
export type V=[number,number,number]
export type Basis=[across:V,down:V,face:V]
export const eye={f:1100,x:500,y:350}
export function table(f:Frame):Lens{
  const q=f.w/f.width
  return {cx:(eye.x-f.left)*q,cy:(eye.y-f.top)*q,focal:eye.f*q}
}
export const unit=.57/180
// The folder lies with its hinge at the back, a little turned towards the lamp.
export const folder={hinge:[.07,1,4.72] as V,turn:.19,thick:44,stack:36}
export function lying(turn:number,tilt=0,roll=0):Basis{
  const c=Math.cos(turn),s=Math.sin(turn),a=Math.cos(tilt),b=Math.sin(tilt),d=Math.cos(roll),e=Math.sin(roll)
  // Tilt lifts the near edge, roll the right one.
  const u:V=[c,0,-s],v:V=[-s*a,-b,-c*a],n:V=[s*b,-a,c*b]
  return [u.map((x,i)=>x*d+n[i]*e) as V,v,n.map((x,i)=>x*d-u[i]*e) as V]
}
const facing:Basis=[[1,0,0],[0,1,0],[0,0,-1]]
export const plus=(a:V,...parts:[V,number][]):V=>a.map((x,i)=>parts.reduce((n,[v,k])=>n+v[i]*k,x)) as V
// A sheet as large as the leaf on top of the papers in the folder.
export const page={width:width*.918*230/height,height:height*.937*230/height}
export function onStack(lift=0):V{
  const [u,v,n]=lying(folder.turn)
  return plus(folder.hinge,[u,2*unit],[v,115*unit],[n,(folder.stack+lift)*unit])
}
type Lens={cx:number,cy:number,focal:number}

// Turn from one direction to another by the shortest way.
export function between(a:Basis,b:Basis,k:number):Basis{
  if(k<=0)return a
  if(k>=1)return b
  // What the turn does, seen from a, and its axis and angle.
  const m=a.map(p=>b.map(q=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2]))
  const angle=Math.acos(Math.max(-1,Math.min(1,(m[0][0]+m[1][1]+m[2][2]-1)/2)))
  if(angle<1e-6)return b
  const s=2*Math.sin(angle),x=(m[2][1]-m[1][2])/s,y=(m[0][2]-m[2][0])/s,z=(m[1][0]-m[0][1])/s
  const c=Math.cos(k*angle),d=Math.sin(k*angle),e=1-c
  const r=[[c+x*x*e,x*y*e-z*d,x*z*e+y*d],[y*x*e+z*d,c+y*y*e,y*z*e-x*d],[z*x*e-y*d,z*y*e+x*d,c+z*z*e]]
  return [0,1,2].map(j=>[0,1,2].map(i=>a[0][i]*r[0][j]+a[1][i]*r[1][j]+a[2][i]*r[2][j])) as Basis
}
export const towardUs=(k:number,to:Basis)=>between(facing,to,k)

// The same camera frames the meadow during the turn and after it.
export function postcardFrame(w:number,h:number,t:number){
  const narrow=portrait(w,h)
  const k=travel(t,[[172.08,1.17],[174.4,1],[175.54,1.02],[177.12,1.14],[178.65,1.179],[181,1.04]])
  const speak=ease(175.31,177.49,t)
  const s=Math.min(w*(narrow?.96:.61)/704,h*(narrow?.51:.979)/688)*k
  const x=539-51*speak,y=365+49*speak
  const width=w/s
  const left=narrow?x-width*.5:x-width*.706
  const top=y-(narrow?.628:.49)*h/s
  return {w,h,left,top,width}
}

// Bend a sheet around a cylinder. Arc length in either direction is
// constant. Reversing sides reveals the moving landscape on its back.
export function surface(cam:Lens,origin:Mark,w:number,h:number,
  yaw:number,pitch:number,roll:number,bend:number,perspective=1){
  return sheet(cam,origin,w,h,basis(yaw,pitch,roll),bend,perspective)
}
function basis(yaw:number,pitch:number,roll:number):Basis{
  const sy=Math.sin(yaw),by=Math.cos(yaw),sp=Math.sin(pitch),bp=Math.cos(pitch)
  const sr=Math.sin(roll),br=Math.cos(roll)
  return [[br*by-sr*sy*sp,sr*by+br*sy*sp,-sy*bp],[-sr*bp,br*bp,sp],[-br*sy-sr*by*sp,br*by*sp-sr*sy,-by*bp]]
}
export function sheet(cam:Lens,origin:Mark,w:number,h:number,[across,down,face]:Basis,bend:number,perspective=1){
  const {focal,cx,cy}=cam
  const x0=(origin.x-cx)*origin.depth/focal,y0=(origin.y-cy)*origin.depth/focal
  return (u:number,v:number):Mark=>{
    u-=.5;v-=.5
    const flat=Math.abs(bend)<.00001
    const a=w*(flat?u:Math.sin(bend*u)/bend),b=h*v,n=w*(flat?0:(1-Math.cos(bend*u))/bend)
    const depth=origin.depth+a*across[2]+b*down[2]+n*face[2]
    const k=focal/Math.max(1e-4*origin.depth,mix(origin.depth,depth,perspective))
    return {x:cx+k*(x0+a*across[0]+b*down[0]+n*face[0]),y:cy+k*(y0+a*across[1]+b*down[1]+n*face[1]),depth}
  }
}
export type Sheet=ReturnType<typeof surface>
export const departure=171.31,edgeOn=172.204,arrival=173.768
export function leaf(w:number,h:number,t:number){
  const W=width*.918,H=height*.937
  const start=ease(departure,171.989,t)
  // At takeoff the sheet is seen by the camera of the desk, so all four corners
  // meet the paper in the folder. On its way up it passes to the lens of the meadow.
  const from=table(desk(w,h,t+delay)),place=onStack(1),size=unit*230/height
  const cam={cx:mix(from.cx,w/2,start),cy:mix(from.cy,h/2,start),
    focal:mix(from.focal,Math.min(w*1.28,h*1.21,Math.max(w*.78,h*.68)),start)}
  const ox=from.cx+from.focal*place[0]/place[2],oy=from.cy+from.focal*place[1]/place[2]
  const f=postcardFrame(w,h,t)
  const [tx,ty]=pixel(f,499,369)
  const face=Math.min(486*w/f.width,h*1.006*W/H)
  const cover=Math.max(w,h*W/H)*1.164/face
  const rest=from.focal*size/place[2]
  const into=travel(t,[[departure,.39],[171.81,.44],[172.22,.497],[172.73,.76],
    [173.12,1.27],[173.47,1.87],[arrival,cover]])
  const scale=mix(rest,into*face/W,start)
  const fit=W*scale/face
  const ratio=fit<.82?fit:fit>1.18?1:1-(1.18-fit)**2/.72
  const dive=ease(173.11,arrival,t)
  const px=mix(tx,w*.5,dive)
  const py=mix(ty,h*.5,dive)
  const rise=windowed(t,departure,171.999,172.01,172.83)
  const x=mix(ox,px,start)-rise*.043*w
  const y=mix(oy,py,start)-rise*.079*h
  const yaw=travel(t,[[departure,-.2],[171.78,-.336],[edgeOn,Math.PI/2],[172.71,3.062],[173.11,Math.PI]])
  const tilt=travel(t,[[departure,-.75],[171.93,-.42],[172.49,.141],[173.11,0]])
  const roll=travel(t,[[departure,.05],[171.72,.17],[172.29,-.167],[173.11,0]])
  const bend=travel(t,[[departure,0],[171.61,-1.06],[171.98,.833],[172.38,-.94],[172.91,.22],[173.11,0]])
  const origin={x,y,depth:cam.focal/scale}
  const at=sheet(cam,origin,W,H,between(lying(folder.turn),basis(yaw,tilt,roll),start),bend)
  return {at,cam,origin,scale,ratio,px,py,fit,sourceW:W*scale/ratio,sourceH:H*scale/ratio}
}
export type Leaf=ReturnType<typeof leaf>
