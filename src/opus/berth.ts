import {focus} from '../november/finale/stage.ts'
import {coding,crossing,zoom,ramp} from '../december/schedule.ts'
import {beat} from './cues.ts'
import {rows} from './words.ts'

// Where the poem stands on the page: left edge, top, width, height. The train
// runs along the line after it.
export const poem=[-16.7,-10.25,12.5,21.2] as const
export const railAt=poem[1]+15.72*poem[3]/rows
// Where the train stands when it has folded up, and when it leaves.
export const depot=-5.6,leaves=136.7,over=140
// The film plays on past its last beat for this long, in seconds, while the
// painted station takes over from the paper one.
export const tail=.62
// One unit of the painted engine, in paper. Both locomotives are as long.
export const unit=.0069,nose=2.66
// It gets away gently, and from then on keeps the painted train's own pace.
const pace=coding.speed*unit/coding.scale*beat,away=1.8
export const ride=(b:number)=>depot+pace*away*ramp((b-leaves)/away)

// The last camera. It stands square to the track, exactly where the station's
// painting is drawn from, so that flat cards can take the painting's place.
export const face=railAt+.52,back=14
export function berth(aspect:number){
  const h=1080,w=h*aspect,{x,y,k}=focus(w,h),K=k*zoom(0)
  const px=K*coding.scale/unit,f=px*back,rail=y+K*coding.y
  const eye=[ride(over)+nose-(x+K*crossing(0)-w/2)/px,.1+(rail-h/2)/px,face+back] as const
  // From a place in the picture, in 1080ths of its height, to a card at depth z.
  const at=(X:number,Y:number,z:number)=>[eye[0]+(X-w/2)/f*(eye[2]-z),eye[1]-(Y-h/2)/f*(eye[2]-z)] as const
  return {w,h,K,f,rail,eye,at,fov:2*Math.atan(h/2/f)*180/Math.PI}
}
export type Berth=ReturnType<typeof berth>
