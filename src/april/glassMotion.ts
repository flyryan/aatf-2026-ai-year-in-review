import {keys,ease,windowed,mix,pulse,TAU} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'

export const opus=[8.60,9.02]
export const total=181
// Same inverse tempo curve as glint_time() in the April score. One
// contact per successful trial. This is not a count of distinct bugs.
export const glintTime=(n:number)=>11.5+2.7*(Math.sqrt(.16**2+3.36*(n-1)/(total-1))-.16)/1.68
export function lit(t:number){
  if(t<11.5)return 0
  const u=sat((t-11.5)/2.7)
  return 1+Math.floor((total-1)*(.16*u+.84*u*u)+1e-8)
}
export const deskEnd=24
export const keyContact=20.87
// The camera tracks the hovering butterfly as it crosses the bench.
// At the end of the display the key is just ahead of its right wing.
export const crossing=(t:number)=>161*ease(4.88,13.54,t)
export const approach=(t:number)=>ease(15.07,keyContact,t)
export const descent=(t:number)=>ease(16.13,keyContact,t)
export function glassTime(t:number,low:boolean){
  if(!low)return t
  if(t<0)return 0
  if(t<6)return 4.26
  if(t<11)return 9.6
  return t<16?14.74:21.83
}

// Long lenses keep the window still as four rigid brass spars hinge
// around the thorax. Rotate in three axes before orthographic projection.
type V=[number,number,number]
export function flight(t:number){
  const hover=windowed(t,1.61,4.16,18.24,keyContact)
  const perched=1-windowed(t,1.61,2.38,19.9,keyContact)
  const display=windowed(t,4.66,7.89,14.68,18.69)
  // Positive Z is towards the viewer. Heading turns around the vertical
  // axis of the room. Pitch raises the nose. The dorsal normal points
  // up on the key and away from us in the upright, chest-on display.
  const perch=1.1769
  const outbound=mix(perch-TAU,0,ease(1.55,3,t))
  const heading=outbound+keys(t,[[0,0],[14.56,0],[17.38,1.475],[keyContact,perch]])
  const pitch=keys(t,[[0,-.04757],[1.54,-.04757],[2.1,.458],[2.4,.271],[3,-.631],[4.67,1.34],[5.9,1.271],[7.76,1.437],[11.2,1.38],[14.32,1.436],
    [15.96,1.303],[17.12,.954],[18.78,-.149],[19.51,-.177],[keyContact,-.04757]])
  const bank=keys(t,[[0,.16111],[1.59,.16111],[2.27,-.269],[2.79,.285],[3.28,.077],
    [3.94,-.087],[4.8,-.113],[7.61,.018],[10.56,-.069],[14.53,.02],
    [16.6,.12],[18.38,.187],[19.68,.167],[keyContact,.16111]])
  const drift=windowed(t,4.66,6,12.61,14.49)
  // Complete the level turn first. Head straight out of the screen and
  // pull up in that same vertical plane. There is no yaw during the rise.
  const depart=685+30*(1-Math.cos(outbound))-(71+30*(1-Math.cos(perch)))*(1-ease(1.55,2.34,t))
  const x0=depart-crossing(t)+drift*(6*Math.sin(1.35*t)-7)
  const x=mix(x0,614,approach(t))
  const y=keys(t,[[0,441],[1.61,441],[2.3,282],[3,374],[4.83,259],[5.93,282],
    [7.99,265],[10.33,278],[11.2,264],[14.66,267],[16.13,263]])
    +drift*(6*Math.sin(2.234*t)+2.28*Math.cos(1.67*t))
    +178*descent(t)-9*windowed(t,17.61,18.36,19.15,20.02)
  const size=keys(t,[[0,.275],[1.89,.275],[2.37,.212],[3,.272],[4.81,.516],[6.17,.494],[8.21,.54],[10.68,.538],
    [14.27,.582],[16.3,.489],[18.27,.337],[keyContact,.275]])
  // Three unhurried strokes on the way up, two strokes to brake.
  // The hindwings follow the leading edges by a fraction of a beat.
  const flap=(lag:number)=>{
    const time=t-lag
    // Fold early enough to clear the rising head, without stopping
    // the upstroke or adding another wingbeat before the pull-up.
    const u=sat((time-2.9)/.78)
    const x=time+.7*u*(1-u)
    const open=keys(x,[[-4,1.31],[-1.37,1.205],[0,1.26],[1.18,1.21],[1.56,1.36],[2.08,.023],[2.61,1.13],[2.9,.095],
      [3.68,1.16],[4.25,.093],[5.24,.38],[7.7,.058],[10.47,.11],[11.48,.016],[14.48,.08],
      [15.168,.32],[16.146,.08],[17.62,.996],[18.36,.082],[19.14,1.19],[20.04,.22],
      [20.94,1.27],[21.8,1.12],[23.5,1.27],[25,1.235]])
    return open+(.061-.051*display)*drift*Math.sin(5.04*x)
  }
  const angle=flap(0),lag=flap(.062)
  const twist=.033*hover*Math.sin(3.79*t)
  const ch=Math.cos(heading),sh=Math.sin(heading),cp=Math.cos(pitch),sp=Math.sin(pitch)
  const ct=Math.cos(bank),st=Math.sin(bank)
  function rotate(lateral:number,axial:number,high:number):V{
    const span=ct*lateral+st*high,up=ct*high-st*lateral
    const forward=-cp*axial-sp*up
    return [ch*span+sh*forward,sp*axial-cp*up,-sh*span+ch*forward]
  }
  const base=rotate(1,0,0),axis=rotate(0,1,0),normal=rotate(0,0,1)
  const profile=ease(.27,.79,Math.abs(base[2]))
  const scoop=windowed(t,2.94,3.44,3.96,4.47)
  function plane(sign:number,hind:boolean){
    const fold=(hind?lag:angle)+sign*twist
    // As the wings close, their leading edges rake back over the
    // abdomen. Turn the spars in the folded plane about each socket.
    const rake=mix(.79*profile*ease(.2,1.1,fold),1,perched)
    const sweep=sign*rake*(hind?.092:.504)
    const cs=Math.cos(sweep),ss=Math.sin(sweep),u=Math.cos(fold),v=sign*Math.sin(fold)
    // On the pull-up the forewings catch the air while the hindwings
    // trail. Rotate each panel about its spar, keeping the chord rigid.
    const feather=(hind?.224:-.317)*scoop
    const cf=Math.cos(feather),sf=Math.sin(feather)
    const along=rotate(u*cs,ss,v*cs)
    const chord=rotate(-u*ss*cf-v*sf,cs*cf,-v*ss*cf+u*sf)
    const normal=rotate(u*ss*sf-v*cf,-cs*sf,v*ss*sf+u*cf)
    const hinge=30*sign,j=hind?14:-11
    const seat=(hind?6:-5)*ease(.35,.83,sign*base[2])
    const root=rotate(hinge,j,seat)
    return {along,axis:chord,normal,depth:along[2]*sign,hinge,j,root,near:base[2]*sign>.12}
  }
  return {x,y,size,base,axis,normal,plane,angle,hover,display,heading,pitch,profile}
}

export type Flight=ReturnType<typeof flight>
export function keyPose(t:number){
  const contact=pulse(t,keyContact+.036,.05)
  return {x:531,y:456+1.25*contact,angle:.161-.011*contact}
}
