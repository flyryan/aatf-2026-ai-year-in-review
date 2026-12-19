import {ease,mix} from '../overture/paint.ts'
import {flightTime,planeAt,type View} from './formation.ts'

// Three members of the original formation peel off in order. The last
// wing covers the camera while it goes from sky to workroom. Draw that
// same piece of paper in front of both sets, including their lettering.
export const scouts=[42,39,36].map((id,i)=>{
  const peak=[-.54,-.287,0][i]
  return {id,i,peak,start:peak-.604}
})
export function flyPast({id,i,peak}:typeof scouts[number],t:number,v:View){
  const dt=t-peak
  const {w,h}=v,d=Math.max(w,h)
  const plane=planeAt(v,id,flightTime(9+Math.min(t,-.01)))
  const a=ease(-.604,-.181,dt)
  // Perspective at the lens. The centre accelerates along a shallow
  // rising line as a bank brings the broad side of the wing over us.
  const run=i===2
  const u=dt<0?Math.exp(13.6*dt):1+13.6*dt
  const zoom=dt<0?1/(1+248*dt*dt):1/(1+17*dt*dt)
  const span=run?d*(.049+3.19*zoom):d*(.053+.48/(1+69*dt*dt))
  const angle=run?-.253-.259*dt:i===1?-.334:-.182
  const dx=d*(run?.499:.48)*u
  const x=w*(run?.383:.459)+dx
  const y=h*(run?.745:i===1?.577:.845)-dx*(run?.459:i===1?.356:.194)
  plane.x=mix(plane.x,x,a)
  plane.y=mix(plane.y,y,a)
  plane.angle=mix(plane.angle,angle,a)
  plane.bank=mix(plane.bank,(run?1.355:1.023)-.47*dt,a)
  plane.pitch=mix(plane.pitch,-.504+.356*zoom,a)
  plane.span=mix(plane.span,span,a)
  plane.z=mix(plane.z,.09,a)
  return {view:{...v,focal:v.focal+span*3.4*a},plane}
}
