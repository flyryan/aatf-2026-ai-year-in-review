import {type C,ease,mix,spot,windowed} from '../overture/paint.ts'
import {cols,rows,socket,pieces} from '../february/mosaic.ts'
import {boxFrame} from '../february/music.ts'
import {dolly,shot,tallY} from './camera.ts'
import {pixelColors} from './trials.ts'

// The display is small enough to come completely inside the box lid.
// Match on the windmill itself, then discover the CRT around it. Its
// screen centre in world units is (284,132) + .48 * (503,369).
export const change=130.36
const cx=284+.48*503,cy=132+.48*369
const start=129.11
export function desk(w:number,h:number,t:number,low:boolean){
  const a=w/h,phone=a<1.12
  const focus=ease(1.02,6.7,t)-.73*ease(7.22,8.96,t)
  const width=phone?Math.max(551,822*a):Math.max(1000,a*532)
  const vw=width/(1+(phone?.042:.137)*focus)
  const v=phone?shot(w,h,651,286,vw,.5,tallY(a)):
    shot(w,h,668,320,vw,.736,mix(.565,.536,ease(1.77,2.43,a)))
  if(phone&&v.left+v.width>1000)v.left=1000-v.width
  if(low||t>=1.85)return v
  const mouth=shot(w,h,cx,cy,phone?183:Math.max(301,167*a),phone?.5:.692,phone?.61:.501)
  return dolly(mouth,v,cx,cy,ease(-.889,1.85,t))
}

export function relay(c:C,w:number,h:number,t:number){
  if(t<=start||t>=131)return
  const old=boxFrame(w,h,t-113,false,true)
  const v=desk(w,h,t-131,false)
  const out=ease(129.49,change,t)
  const enter=ease(change,130.988,t)
  const space=ease(129.66,change,t)
  const darkness=out*(1-enter)
  c.save()
  c.globalAlpha*=darkness
  c.fillStyle='#111c23'
  c.fillRect(0,0,w,h)
  c.restore()
  const unit=23*.48*w/v.width
  for(const {x,y,face} of pieces){
    const when=start+.087*Math.hypot(x,y)
    const power=ease(when,when+.38,t)
    if(!power)continue
    const u=(x+6.5)/cols,q=(y+4.5)/rows
    const [px,py]=socket(u,q)
    const a=w/old.vw,b=w/v.width
    const tx=mix((358+.731*px-old.left)*a,(cx-v.left)*b+unit*(x+.039*y),space)
    const ty=mix((2+.725*py-old.top)*a,(cy-v.top)*b+unit*(y-.022*x),space)
    c.save()
    c.transform(mix(.731*a*338/cols,unit,space),mix(.725*a*(-24-24*q)/cols,-.022*unit,space),
      mix(.731*a*24/rows,.039*unit,space),mix(.725*a*(253-24*u)/rows,unit,space),tx,ty)
    c.globalAlpha*=power*(1-enter)
    c.fillStyle=pixelColors[face]
    const edge=mix(.423,9/23,space)
    c.fillRect(-edge,-edge,edge*2,edge*2)
    if(face){
      c.globalCompositeOperation='screen'
      c.globalAlpha*=windowed(t,when,when+.37,when+.65,130.99)*.58
      spot(c,0,0,1.73,1.73,pixelColors[face],pixelColors[face]+'75',pixelColors[face]+'00')
    }
    c.restore()
  }
}
