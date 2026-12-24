import type {Frame,View} from '../station.ts'
import {cues,film,reel,whirl} from './place.ts'
import {ease,mix,sat,track,upright} from './moves.ts'
import {lean} from './glsl.ts'
import {middle} from '../pool/whirl.ts'

type Size=Pick<Frame,'w'|'h'>
type P3=[number,number,number]
// ---- The city, seen from its streets, and from the one window outwards
// The tower in the middle, with the window that comes on first
const window1=[0,-12.5,-27] as const
// Each step back is as large as the one before, seen from the same point.
const away=track([[film.one-.6,.30],[13.8,.36],[14.2,.46],[film.ten,.86],[film.hundred,1.75],[film.thousands,2.62],[film.whirl,3.22],[18,3.42]])

// ---- Around the whirl: how far from its middle, how high above it, how far
// round, and where in the picture its middle is.
// The half of the picture's height that has to be seen there, in metres
const rim=6.1
interface Round{far:number,high:number,round:number,x:number,y:number,half:number,at?:P3}
function around(r:Round,f:Size):View{
  const [cx,cy,cz]=r.at??whirl.at,ch=Math.cos(r.high),sh=Math.sin(r.high),ca=Math.cos(r.round),sa=Math.sin(r.round)
  const back:P3=[sa*ch,sh,ca*ch],right:P3=[ca,0,-sa],up:P3=[-sa*sh,ch,-ca*sh]
  const wide=r.half*f.w/f.h,at=(i:number)=>[cx,cy,cz][i]-right[i]*r.x*wide-up[i]*r.y*r.half
  const target:P3=[at(0),at(1),at(2)]
  return {position:target.map((c,i)=>c+back[i]*r.far) as P3,target,fov:2*Math.atan(r.half/r.far)*180/Math.PI,focus:r.far,blur:0}
}
// The model at the right with room for the note; upright below the note.
export function before(t:number,f:Size):Round{
  const p=upright(f),shape=f.w/f.h,push=ease(3,9.4,t)
  return {far:mix(17.5,23,p)-1.1*push,high:mix(.20,.24,p)+.05*push,round:mix(-.10,-.05,p)+.05*push,x:mix(.40,.15,p),y:mix(.05,-.14,p),
    half:Math.max(7.3,mix(12.9,8.1,p)/shape)*(1-.04*push)}
}
// Later in the middle, then from right above, down its own axis.
function after(t:number,f:Size):Round{
  const p=upright(f),shape=f.w/f.h,rise=ease(film.green-1.6,film.end-.2,t),slow=t-20
  // It goes with the lights when they sink onto the water.
  return {at:middle(t-film.end),far:mix(mix(18,23,p)-.12*slow,14,rise),high:mix(mix(.20,.74,ease(17.6,25,t)),Math.PI/2-lean,rise),round:mix(.16-.045*slow,0,rise),x:0,y:mix(mix(.02,-.02,p),0,rise),
    half:mix(Math.max(mix(7.8,6.0,ease(18.4,24.4,t)),mix(mix(12.2,10.2,ease(18.4,24.4,t)),mix(7.6,6.5,ease(18.4,24.4,t)),p)/shape),Math.max(rim,mix(rim,5.4,p)/shape),rise)}
}
const blend=(a:View,b:View,k:number):View=>{
  const at=(x:P3,y:P3)=>x.map((v,i)=>mix(v,y[i],k)) as P3
  return {position:at(a.position,b.position),target:at(a.target,b.target),fov:mix(a.fov,b.fov,k),focus:mix(a.focus??10,b.focus??10,k),blur:0}
}
// The first picture, for `music`: level, straight ahead, almost at rest. The
// skyline stands dark against the evening. Valid for every t before it, too.
export function arrival(f:Size&{t:number}):View{
  const p=upright(f),s=f.t<0?-.10*Math.log(1-f.t):.10*f.t
  const y=-5.6+s
  return {position:[0,y,.4-.4*s],target:[0,y+mix(1.9,1.2,p),-27],fov:mix(40,56,p),focus:27,blur:0}
}

// The picture as the film shows it, on the film's own time.
export function inner(f:Size&{t:number}):View{
  const t=reel(f.t),p=upright(f)
  if(t<4.4)return blend(arrival({...f,t}),around(before(t,f),f),ease(.2,4.4,t))
  if(t<film.stroke+.8)return around(before(t,f),f)
  if(t<18){
    const d=Math.exp(away(t)[0])*(1+.5*sat((.72-f.w/f.h)/.24)*ease(14.0,14.75,t)*(1-ease(15,16,t)))
    const u=ease(14.2,17.4,t),tilt=mix(.02,.40,u),yaw=mix(.10,0,u),l=Math.hypot(tilt,yaw,1)
    const close:View={position:[yaw/l*d,window1[1]+tilt/l*d+mix(0,.35,u),window1[2]+d/l],target:[...window1],fov:mix(41,54,p*.8),focus:Math.max(.5,d),blur:0}
    if(t<14.4){
      // The eye is on the window first, then the visitor gets there.
      const from=around(before(t,f),f),near=blend(from,close,ease(film.stroke+1.2,13.8,t)),aim=blend(from,close,ease(film.stroke+.8,film.one,t))
      return {...near,target:aim.target}
    }
    return blend(close,around(after(18,f),f),ease(16.2,18,t))
  }
  return around(after(t,f),f)
}
// The last picture, for `pool`: round, and in the middle. In this station's own
// seconds, and valid beyond its end.
export const departure=(f:Size&{t:number}):View=>inner(f)
// ---- The player. It steps back from the visitor's own picture, so that nobody
// believes that the film in front of him has stopped.
export const shrink=(f:Size)=>mix(.80,.84,upright(f))
export const player=(t:number)=>ease(6.6,8.2,t)*(1-ease(cues.play+.1,cues.stroke-.1,t))
export const scale=(f:Size&{t:number})=>1/mix(1,1/shrink(f),player(f.t))
export function view(f:Frame):View{
  if(f.t<0)return arrival(f)
  const v=inner(f),s=scale(f)
  return s===1?v:{...v,fov:2*Math.atan(Math.tan(v.fov*Math.PI/360)/s)*180/Math.PI}
}
