import {type C,ease,mix} from '../overture/paint.ts'
import {cols,rows,socket} from '../february/mosaic.ts'
import {boxFrame} from '../february/lid.ts'
import {dolly,shot,tallY} from './camera.ts'
import {ignition,phosphor,glass} from './tube.ts'

// The display is small enough to come completely inside the box lid.
// Match on the windmill itself, then discover the CRT around it. Its
// screen centre in world units is (284,132) + .48 * (503,369).
export const change=130
const cx=284+.48*503,cy=132+.48*369
const start=131+ignition
export function desk(w:number,h:number,t:number,low:boolean){
  const a=w/h,phone=a<1.12
  const width=phone?Math.max(551,822*a):Math.max(1000,a*532)
  const vw=width*(low?1:.968+.032*ease(.33,8.96,t))
  const v=phone?shot(w,h,651,286,vw,.5,tallY(a)):
    shot(w,h,668,320,vw,.736,mix(.565,.536,ease(1.77,2.43,a)))
  if(phone&&v.left+v.width>1000)v.left=1000-v.width
  if(low||t>=1.99)return v
  const mouth=alignment(w,h)
  return dolly(mouth,v,cx,cy,ease(-.684,1.99,t))
}

// Hold the last box framing. Match the diagonal of the lit sails in
// pixels, not the outside dimensions of two different cases. This is
// also the resting position of the new camera until the glass appears.
export function alignment(w:number,h:number){
  const old=boxFrame(w,h,change-113,false,true)
  const [x,y]=socket(.5,.5)
  const [ex,ey]=socket(.5+2/cols,.5-4/rows)
  const [gx,gy]=glass(50,-100),[mx,my]=glass(0,0)
  const span=old.vw*.48*Math.hypot(gx-mx,gy-my)/Math.hypot((ex-x)*.731,(ey-y)*.725)
  const u=(358+.731*x-old.left)/old.vw
  const v=(2+.725*y-old.top)/old.vh
  return shot(w,h,cx+.48*mx,cy+.48*my,span,u,v)
}

export function relay(c:C,w:number,h:number,t:number){
  if(t<=start||t>=change)return
  const old=boxFrame(w,h,t-113,false,true)
  const v=desk(w,h,t-131,false)
  // Lift the enamel before curving it. Once the pixels change shape,
  // the old socket must no longer be visible through the gaps.
  const darkness=ease(129.42,129.956,t)
  const space=ease(129.53,change,t)
  c.save()
  c.globalAlpha*=darkness
  c.fillStyle='#111c23'
  c.fillRect(0,0,w,h)
  c.restore()
  const a=w/old.vw,b=w/v.width
  const x0=(cx-v.left)*b,y0=(cy-v.top)*b,scale=.48*b
  c.save();c.translate(x0,y0);c.scale(scale,scale)
  phosphor(c,t-131,(x,y)=>{
    const [u,r]=socket(.5+x/(25*cols),.5+y/(25*rows))
    return [((358+.731*u-old.left)*a-x0)/scale,((2+.725*r-old.top)*a-y0)/scale]
  },space)
  c.restore()
}
