import {mix,sat,smooth,TAU} from '../stage/math.ts'
import {travel,libraryCamera} from './camera.ts'
import {elevation} from './streamlines.ts'
import {mouth} from './passage.ts'
import type {FlowPose} from './flow-map.ts'

// A time-lapse of successively smaller reference fields. A single fast
// region contracts in all dimensions. Each tracer flows *out* at a pole.
export function solution(t:number):FlowPose{
  const u=sat((t-40.94)/5.44)
  const tau=Math.max(.00009,1-u**1.79)
  const rise=smooth(33.37,37.77,t)
  return {
    tilt:elevation+.677*(1-rise)-.042*Math.sin((t-38.7)*1.14)*rise+.086*u,
    azimuth:.236*(t-39.52)+.48*u*u,
    tau, perspective:.165,
    clock:.157*(t-30)+.0059*(t-35)**2+.79*u**3,
    reveal:1.5*smooth(33.46,36.68,t),
    power:(.663+.224*rise+u*.206)*(1-smooth(46.18,46.42,t))
  }
}

// The projection of the mouth stays locked to the gallery. During the
// passage the lens itself goes below the surface (see passage.ts).
export function chamber(w:number,h:number,t:number){
  const phone=1-smooth(.94,1.33,w/h)
  const camera=libraryCamera(t,w/h)
  const angle=-camera.orbit-camera.roll
  const rx=h*mouth/(2*Math.tan(TAU*camera.fov/720)*camera.position[1])
  const rise=travel(t,[[33.31,0],[34.04,.089],[35.21,.648],[36.93,.943],[39.6,1],[41.7,.971],[45.5,.835]])
  const hero=smooth(36.33,39.38,t)*(1-smooth(40.13,42.36,t))
  const center=smooth(29.98,32.95,t)
  const turn=angle-.085*Math.max(0,t-30)
  const slide=(.125-.122*hero)*(1-phone)-.053*phone
  const X=w*(.5+slide*center)
  const base=Math.max(w*.001279,h*.001719)
  const pull=travel(t,[[29.85,1],[30.46,.82],[31,.5],[31.55,.183],[32.83,.026],[34,.005],[35.3,0]])
  const S=base*Math.exp(pull*Math.log(8.5*h/(278*base)))*
    (1+.066*hero+.037*smooth(42,46,t))
  const radius=278*S,flat=36*S
  const handoff=smooth(29.22,29.88,t)
  const flip=travel(t,[[30.13,0],[30.42,.78],[30.58,.977],[30.76,.99],[31.04,1]])
  const waterX=mix(rx,radius,handoff)
  const waterY=mix(waterX,flat,flip)
  const sun=smooth(33.33,37.68,t)*(1-smooth(41.48,46.49,t))
  const k=Math.min(w*.000691,h*.00061)*S/base
  const railX=284*S,railY=41/36*waterY,railHeight=k*232*flip*(.385+.615*smooth(30.36,31.49,t))
  const dx=Math.min(w*.192,h*.225)*S/base
  const anchor=railY*Math.sqrt(1-(dx/railX)**2)-railHeight
  // Keep the contact shadows on screen once the initial pullback clears.
  const lift=smooth(31.1,31.98,t)*Math.max(0,.843*h+anchor+281*k-.972*h)
  const Y=h*(.5+.343*smooth(30.19,30.98,t))-lift
  const pawX=X+dx,pawY=Y+anchor
  const full=Math.min(h*(.875-.233*phone),w*(.785+.23*phone))
  const size=full*rise*(1-lift/(h*.86))
  const flowY=Y-size*.432-h*.002*smooth(35.5,39.6,t)
  return {X,Y,S,sun,turn,waterX,waterY,railX,railY,railHeight,pawX,pawY,k,phone,flowY,size,hero,pose:solution(t)}
}
export type Chamber=ReturnType<typeof chamber>
