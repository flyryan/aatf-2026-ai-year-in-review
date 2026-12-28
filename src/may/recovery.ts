import {type C,ease,mix,oval,spot,tint} from '../overture/paint.ts'
import {airborne} from '../april/butterfly.ts'
import {rig} from '../april/glassMotion.ts'
import {deskFrame,leaving,departure} from './dispatch.ts'
import {bootFrame} from './boot.ts'
import {winter} from './winter.ts'
import {passingPier} from './pan.ts'
import {may} from './timing.ts'
import type {Art} from './art.ts'

const from=46.17,to=50.77
export const roomEnters=46.75
const sweep=1.91
export const inFlight=(t:number)=>t>=from&&t<=to
export const relight=48.12

// The two rooms touch at a dark window post. The butterfly and camera
// travel past it together, without a dissolve through the power plant.
export function wingAt(w:number,h:number,t:number){
  const f=deskFrame(w,h,t-may.wire)
  const base=departure(t-may.range)
  const scale=w/f.width
  const turn=ease(from,47.28,t)
  const move=ease(46.41,48.93,t)
  const exit=ease(48.41,50.42,t)
  const drift=ease(from,47.5,t)
  const small=w/h<1.12
  const fly=(s:number)=>.10+1.14*(.5+.5*Math.cos(4.31*s-1.2))**1.22
  const phase=t-46.73
  const heading=mix(base.heading,1.027+.236*ease(47.18,47.8,t)-.48*ease(48.13,49.75,t),turn)
  const pitch=mix(base.pitch,-.25+.53*ease(47.47,48.36,t)+.81*ease(48.36,49.58,t),turn)
  const size=mix(base.size*scale,Math.min(w*.000328,h*.00043),move)*(1+.24*Math.sin(move*Math.PI)-.44*exit)
  // Work in screen coordinates once it passes in front of the window frame.
  const x=mix((base.x-f.left)*scale,w*(small?.59:.622),move)+w*.224*exit
  const y=mix((base.y-f.top)*scale,h*(small?.421:.367),move)+h*.098*Math.sin(move*Math.PI)-h*.75*exit
  return {x,y,size,heading,pitch,
    bank:mix(base.bank,-.18+.28*Math.cos(phase*3.57),drift),
    angle:mix(base.angle,fly(phase),drift),lag:mix(base.lag,fly(phase-.085),drift),
    twist:base.twist,hover:1,display:.75,perched:0,scoop:0}
}

export function bridge(c:C,w:number,h:number,t:number,a:Art){
  const sw=ease(relight,relight+.58,t)
  const age=t-may.winter
  const view=bootFrame(w,h,age)
  const q=(t-roomEnters)/sweep
  const clear=ease(from,roomEnters,t)
  let shade=()=>{}
  const start=()=>{shade=leaving(c,w,h,t-may.wire,a,1-clear)}
  const end=()=>{
    winter(c,w,h,age,false,a)
    c.save()
    c.fillStyle='rgba(5,20,35,'+(1-sw)*.855+')';c.fillRect(0,0,w,h)
    const lx=(247.5-view.left)*view.k,ly=(46.75-view.top)*view.k
    c.translate(lx,ly);c.scale(view.k,view.k)
    if(sw<1){
      c.globalAlpha=1-sw
      spot(c,0,0,131,106,'#132333cc','#07162800')
      c.rotate(-.456);oval(c,1,6,61,19,tint(c,0,-12,0,24,'#0e141d','#1e2c34','#101926'))
      oval(c,-2,3,19,8,'#394044')
    }
    c.restore()
    c.save()
    c.globalAlpha=sw*(1-ease(48.45,50.34,t))
    c.globalCompositeOperation='screen'
    spot(c,lx,ly,view.k*165,view.k*133,'#fffdebab','#ffc05f41','#ffb94100')
    c.restore()
  }
  passingPier(c,w,h,q,start,end)
  const pose=wingAt(w,h,t)
  const passage=rig(pose)
  // It comes solid out of the dimmed plant. The dark is off it before the next room is seen.
  c.save();c.globalAlpha=mix(mix(1,.72,clear),1,sw)
  if(sw>0){
    c.save();c.globalCompositeOperation='screen'
    c.globalAlpha=sw*.59
    spot(c,pose.x,pose.y,pose.size*455,pose.size*300,'#ffd3848c','#f5a32700');c.restore()
  }
  airborne(c,a.specimen,passage,6.05,undefined,.14+sw*.65)
  c.restore()
  if(clear<1)shade()
}
