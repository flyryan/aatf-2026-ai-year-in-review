import {ease,mix} from '../overture/paint.ts'
import {type Frame,shot,dolly} from '../march/camera.ts'
import {at,wide} from './camera.ts'
import {cues,departDistance,stationDistance} from './timing.ts'
import {signalMount} from './train.ts'

export const slope=.157,scale=.44
export const trackY=(x:number)=>375+x*slope
export const exit=694
export const deskPost=signalMount(exit+37,trackY(exit+37),scale,.51)
export const nose=(t:number)=>exit+scale*departDistance(t)

export function deskCamera(w:number,h:number,t:number){
  const a=w/h,small=a<1.12,follow=ease(4.46,8.23,t)
  const w0=(small?Math.max(666,826*a):Math.max(952,568*a))*(1.033-.048*ease(0,6.05,t))
  const studio=shot(w,h,small?647:684,286,w0,small?.5:.689,small?.624:.499)
  const focus=nose(t)-111
  const macro=shot(w,h,focus,trackY(focus)-35,small?Math.max(304,a*379):Math.max(393,a*226),small?.5:.675,small?.637:.538)
  return dolly(studio,macro,focus,trackY(focus)-35,follow)
}

export const junction=7.57
export const platformY=542,platformScale=.55
// The camera matches speed as the engine crosses the jamb, then
// eases to a halt. The locomotive keeps moving throughout.
const noseAtBoard=(t:number)=>899+platformScale*(departDistance(t)-departDistance(9.66))

export function platformCamera(w:number,h:number,t:number){
  const opening=wide(w,h,689,281,1095,673,.689,.497)
  const close=wide(w,h,689,232,957,616,.702,.492)
  const travel=ease(8.3,13.3,t)-.96*ease(19.3,23,t)
  const f=dolly(opening,close,689,232,travel)
  // Ride alongside the carriage, then drift to a stop at the board.
  const track=Math.max(0,9.88-t)
  f.left-=244*track*track/(track+.44)-232*ease(21.65,24.12,t)
  if(t>20.49){
    // Keep both rails level as the station canopy uncovers the river.
    const bridge=horizon(w,h,t)
    const platformTop=platformY-(stopY-bridge.top)*f.width/bridge.width
    f.top=mix(f.top,platformTop,ease(20.49,22.42,t))
  }
  return f
}

export const stopX=795,stopY=451,bridgeScale=.866
export const riverPost=signalMount(884,stopY,bridgeScale,1.34)
export const {x:postX,y:postY,scale:postScale}=riverPost
export const stopNose=(t:number)=>stopX-bridgeScale*stationDistance(t)
export const lantern=(t:number)=>ease(cues.red-.1,cues.red+.1,t)
export function horizon(w:number,h:number,t:number){
  const a=w/h,small=a<1.12
  const lead=1-ease(22.15,24.76,t)
  const follow=ease(23.48,29.74,t)
  const size=small?Math.max(686,a*947):Math.max(1029,598*a)
  const k=1-.046*follow
  const f=shot(w,h,635+39*follow-327*lead,278,size*k,small?.5:.671,small?.632:.51)
  // The train's red signal and the next watch share one centre and bezel.
  const zoom=ease(32.63,35.06,t)
  const scale=watchRadius(w,h)/(postScale*34)
  const close=shot(w,h,postX,postY,w/scale,small?.5:.698,small?.622:.519)
  return dolly(f,close,postX,postY,zoom)
}

export const watchRadius=(w:number,h:number)=>w/h<1.12?Math.min(.362*w,.244*h):Math.min(.204*w,.325*h)

export function bezel(w:number,h:number,t:number){
  const small=w/h<1.12,x=w*(small?.5:.698)
  // On a phone the crown swings up as the watch grows. Lower it clear of
  // the reviewers' line before that line appears.
  const y=h*(small?.622+.031*ease(37.6,41.2,t):.519)
  const main=watchRadius(w,h)*(1-.148*ease(35.25,37.52,t)+.092*ease(39.32,42.64,t))
  return {x,y,main,r:main/341}
}

export function engineView(f:Frame,t:number){
  const {w,h}=f
  const k=ease(junction,9.93,t),s=w/f.width
  const [tx,ty]=at(f,noseAtBoard(t),platformY)
  let x=tx,y=ty,mag=platformScale*s
  if(k<1){
    const room=deskCamera(w,h,t)
    const [rx,ry]=at(room,nose(t),trackY(nose(t)))
    const original=scale*w/room.width
    // During the pullback track the nameplate instead of the tip of
    // the locomotive, so the train stays framed as its length changes.
    const centre=mix(rx-265*original,x-265*mag,k)
    mag=original**(1-k)*mag**k
    x=centre+265*mag;y=mix(ry,y,k)
  }
  return {x,y,mag,shear:slope*(1-k)}
}
