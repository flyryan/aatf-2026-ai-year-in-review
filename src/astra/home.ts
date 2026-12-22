import {mix,smooth,sat} from '../stage/math.ts'
import {rim} from './hand.ts'
import {hits} from './cues.ts'

export function lens(t:number){
  const dt=t-hits.reply[4],up=1-(1-sat(dt/.58))**2
  return {
    x:rim.x+36-up*14+5*Math.sin(4.6*dt),
    y:rim.y+58-149*up-9*Math.sin(dt*2.94),
    radius:6.5+11*up+6*smooth(8.01,8.58,t)
  }
}

// The desk, clipping mask and refracted image use the same camera, even
// during the few frames where the last drop covers only part of a pixel.
export function studio(t:number,aspect:number,low=false){
  const phone=aspect<1.2
  const move=low?0:.18*smooth(.1,5.64,t)+.82*smooth(5.03,7.74,t)
  const focus=low?0:smooth(4.72,7.52,t)
  const fresh=phone?Math.max(537,Math.min(678,aspect*871)):Math.max(1138,aspect*632)
  const crop=mix(fresh,phone?481:824,move)
  let extent=crop
  let cx=phone?531:mix(387,508,move)
  let cy=mix(phone?Math.max(176,301-fresh/aspect*.151):289,phone?232:281,focus)
  if(t>40){
    const dolly=framing(t,aspect,low)
    extent=dolly.extent;cx=dolly.cx;cy=dolly.cy
  }else if(!low&&t>7.42){
    const approach=smooth(7.42,9.60,t)
    const a=lens(t)
    extent=crop*(Math.min(86,aspect*86)/crop)**approach
    // Finish steering before even a tall phone can see the lateral edge.
    const steer=1-(1-smooth(7.42,8.62,t))*extent/crop
    cx=mix(cx,a.x,steer)
    cy=mix(cy,a.y,steer)
  }
  return {fresh,cx,cy,extent}
}

export function aperture(t:number,ratio:number,extent:number){
  const a=lens(t)
  const rise=smooth(0,.062,t-hits.reply[4])
  const radius=Math.max(1e-7,a.radius/extent*rise*Math.exp(smooth(8.18,9.6,t)*1.57))
  const diameter=2*radius*Math.max(1,ratio)
  const span=Math.min(1,diameter)
  const scale=span+span*(1-span)*(.26+.74*span**3)
  const coverage=radius/Math.hypot(1,1/ratio)
  const opacity=1-smooth(.46,.81,coverage)
  const power=1-smooth(.292,.748,coverage)
  // Overscan as the edge passes out of frame. Keep the image growing
  // through that transition, even as the centre loses its magnification.
  const d=1.37*diameter
  const centre=mix(d/Math.cbrt(1+d**3),1,smooth(.5,.81,coverage))
  const pull=scale*(1+.255*.8*power)/centre
  return {x:a.x,y:a.y,radius,scale,opacity,power,pull}
}

export type Optics=readonly [number,number,number,number]
// The round lens uses diameters in units of the drop radius. The other
// is the conical wall of the water glass, in the drawing's coordinates.
export function optics(t:number,ratio:number):Optics|undefined{
  if(t>7.6&&t<9.6){
    const {radius,scale,power}=aperture(t,ratio,studio(t,ratio).extent)
    return [-scale/radius,scale/ratio/radius,0,power]
  }
  if(t>48.84&&t<51.7){
    const {extent}=framing(t,ratio)
    const v=glassWindow(extent,ratio)
    return [v.width,v.height,v.x,smooth(48.84,49.93,t)]
  }
}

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
  if(t>=7.6&&t<9.6)return aperture(t,ratio,studio(t,ratio).extent).pull
  if(t<=48.84)return 1
  const {extent,start}=framing(t,ratio)
  const {width,aperture:opening}=glassWindow(extent,ratio)
  const magnification=(1+(extent/opening)**3.65-(start/opening)**3.65)**(-1/3.65)
  const extra=1+.117*smooth(48.84,50.59,t)
  return width/extent/magnification*extra
}
