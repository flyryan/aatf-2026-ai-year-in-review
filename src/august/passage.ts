import {ease,mix} from '../overture/paint.ts'
import {shot,type Frame} from '../march/camera.ts'
import {at} from '../june/camera.ts'

// The camera passes through the editor onto one skyline, then draws back
// through the cabin window. Both shots use exactly this world-space crop
// as they meet. Keep drifting past the tallest spire through the turn.
export const through=30.88
export const intoCity=(t:number)=>ease(29.18,through,t)
export const intoCabin=(t:number)=>ease(30.94,32.57,t)
export function skyline(w:number,h:number,t:number){
  const drift=ease(29.68,32.43,t)
  return shot(w,h,608+18*drift,191+4*drift,Math.min(311,274*w/h),.5,.5)
}

// Frame an anchor in the two views before interpolating magnification.
// That keeps its screen trajectory smooth on a very narrow viewport.
function dolly(a:Frame,b:Frame,x:number,y:number,u:number):Frame{
  if(u<=0)return a
  if(u>=1)return b
  const {w,h}=a
  const [ax,ay]=at(a,x,y),[bx,by]=at(b,x,y)
  const width=a.width*(b.width/a.width)**u
  return shot(w,h,x,y,width,mix(ax,bx,u)/w,mix(ay,by,u)/h)
}

export function screenCamera(start:Frame,t:number){
  const {w,h}=start
  const end=shot(w,h,685,286,Math.min(321,114*w/h),.5,.5)
  return dolly(start,end,685,286,intoCity(t))
}

export function cabinCamera(end:Frame,t:number){
  return dolly(skyline(end.w,end.h,t),end,604,219,intoCabin(t))
}

// Only the distant town is seen through the glass. The frame, wooden sill,
// dock, phone, its cast shadow and both of Skunky's paws share this lens.
export function interior(far:Frame,t:number):Frame{
  const d=.209+.791*intoCabin(t)
  if(d===1)return far
  return {...far,width:far.width*d,left:718+(far.left-718)*d,top:205+(far.top-205)*d}
}

export const town=[109,-27,1000,562.5] as const

export function projection(start:Frame,t:number){
  // Project the same island into the tilted glass. As the lens comes
  // square to the screen, lose the skew and the scan lines together.
  const {w,h}=start
  const flight=ease(27.29,31.7,t)
  const width=mix(293,232,flight)
  const kx=386/width,ky=220/(width*.61)
  const dx=(604-468-54*flight)*kx,dy=(219-160-41*flight)*ky
  const [x,y]=at(start,497+dx+.018*dy,197+dy-.071*dx)
  const view=skyline(w,h,t)
  const [ex,ey]=at(view,604,219)
  const u=intoCity(t)
  const sx=w/start.width*kx,sy=w/start.width*ky,scale=w/view.width
  return {x:mix(x,ex,u),y:mix(y,ey,u),slant:1-u,
    sx:sx*(scale/sx)**u,sy:sy*(scale/sy)**u}
}
