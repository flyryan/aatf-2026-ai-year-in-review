import {mix,smooth} from '../stage/math.ts'
import {rim} from './hand.ts'

// Two nested lenses. Centre the photograph on the vessel throughout
// the pullback. Pan only when the corresponding sides of the vessel
// enter frame, so what is in the water stays in the same glass.
export function framing(t:number,ratio:number,low=false){
  const away=low?1:smooth(48.84,51.66,t)
  const end=low?0:smooth(51.7,55.36,t)
  const phone=ratio<1.2
  const wide=phone?Math.max(563,Math.min(604,ratio*998)):Math.max(948,ratio*541)
  const start=Math.min(70,56*ratio)
  const width=start*(wide/start)**away
  const extent=width*(1-(phone?.06:.09)*end)
  const dx=smooth(Math.log(112),Math.log(wide),Math.log(width))
  const dy=smooth(Math.log(89*ratio),Math.log(wide),Math.log(width))
  const cx=mix(rim.x,phone?526+10*end:526+35*end,dx*extent/wide)
  const cy=mix(rim.y+104,phone?243:269,dy*extent/wide)
  return {cx,cy,extent,start}
}
export function glassWindow(extent:number,ratio:number){
  const aperture=Math.max(111,89*ratio)
  const size=mix(extent,aperture,smooth(1,1.215,extent/aperture))
  const x=smooth(113,192,extent)*smooth(113,137,aperture)*1.23
  const glint=smooth(.637,1.316,extent/aperture)
  return {x,y:104,width:size,height:size/ratio,glint,aperture}
}

// Once the water fills only part of the frame, the physical dolly and
// the inner camera share one smooth magnification curve. An independent
// ease on each would put an abrupt second zoom just inside the glass.
export function opticalPull(t:number,ratio:number){
  if(t<=48.84)return 1
  const {extent,start}=framing(t,ratio)
  const {width,aperture}=glassWindow(extent,ratio)
  const magnification=(1+(extent/aperture)**3.65-(start/aperture)**3.65)**(-1/3.65)
  const extra=1+.117*smooth(48.84,50.59,t)
  return width/extent/magnification*extra
}
