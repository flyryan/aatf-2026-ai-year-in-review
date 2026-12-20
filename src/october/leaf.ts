import {ease,mix,windowed} from '../overture/paint.ts'
import {portrait,at as pixel} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {type Mark} from './cupola.ts'
import {type Orbit,folio,width,height} from './bindings.ts'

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
export function surface(cam:Orbit,origin:Mark,w:number,h:number,
  yaw:number,pitch:number,roll:number,bend:number){
  const {focal,cx,cy}=cam
  const x0=(origin.x-cx)*origin.depth/focal,y0=(origin.y-cy)*origin.depth/focal
  const sy=Math.sin(yaw),by=Math.cos(yaw),sp=Math.sin(pitch),bp=Math.cos(pitch)
  const sr=Math.sin(roll),br=Math.cos(roll)
  return (u:number,v:number):Mark=>{
    u-=.5;v-=.5
    const angle=yaw+bend*u
    const dx=w*(Math.abs(bend)<.00001?u*by:(Math.sin(angle)-sy)/bend)
    const z=w*(Math.abs(bend)<.00001?u*sy:(by-Math.cos(angle))/bend)
    const dy=h*v*bp+z*sp,depth=origin.depth-z*bp+h*v*sp
    const k=focal/Math.max(1,depth)
    return {x:cx+k*(x0+br*dx-sr*dy),y:cy+k*(y0+sr*dx+br*dy),depth}
  }
}
export type Sheet=ReturnType<typeof surface>
export const departure=171.31,edgeOn=172.204,arrival=173.768
export function leaf(cam:Orbit){
  const {w,h,t,focal}=cam
  const {page}=folio(t)
  const book=cam.flat(...page(.5,.5,2.4))
  const W=width*.918,H=height*.937
  const start=ease(departure,171.815,t)
  // Frame the same hero area as the incoming shot until the illustration
  // is at full size. From then on only the paper's edges move past us.
  const f=postcardFrame(w,h,t)
  const [tx,ty]=pixel(f,499,369)
  const face=Math.min(486*w/f.width,h*1.006*W/H)
  const cover=Math.max(w,h*W/H)*1.164/face
  const into=travel(t,[[departure,.104],[171.81,.185],[172.22,.317],[172.73,.76],
    [173.12,1.27],[173.47,1.87],[arrival,cover]])
  const scale=mix(focal/book.depth,into*face/W,start)
  const fit=W*scale/face
  const ratio=fit<.82?fit:fit>1.18?1:1-(1.18-fit)**2/.72
  const dive=ease(173.11,arrival,t)
  const px=mix(tx,w*.5,dive)
  const py=mix(ty,h*.5,dive)
  const rise=windowed(t,departure,171.999,172.01,172.83)
  const x=mix(book.x,px,start)-rise*.043*w
  const y=mix(book.y,py,start)-rise*.079*h
  const yaw=cam.yaw*(1-start)+travel(t,[[departure,0],[171.78,-.336],[edgeOn,Math.PI/2],[172.71,3.062],[173.11,Math.PI]])
  const tilt=mix(cam.tilt,0,start)+travel(t,[[departure,0],[171.93,-.42],[172.49,.141],[173.11,0]])
  const roll=travel(t,[[departure,0],[171.72,.17],[172.29,-.167],[173.11,0]])
  const bend=travel(t,[[departure,0],[171.61,-1.06],[171.98,.833],[172.38,-.94],[172.91,.22],[173.11,0]])
  const origin={x,y,depth:focal/scale}
  const at=surface(cam,origin,W,H,yaw,tilt,roll,bend)
  return {at,origin,scale,ratio,px,py,fit,sourceW:W*scale/ratio,sourceH:H*scale/ratio}
}
export type Leaf=ReturnType<typeof leaf>
