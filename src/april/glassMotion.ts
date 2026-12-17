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
  const cruise=windowed(t,4.02,5.53,16.28,17.76)
  const pitchUp=ease(3.66,4.89,t),bank=ease(17.22,20.67,t)
  // Turn in the plane of the desk, then pitch up to show the glass.
  // Angles stay unwrapped. Interpolation by the shortest arc would
  // silently remove the orbit between the perch and the close-up.
  const perch=1.97
  const heading=perch-(perch+TAU)*ease(1.62,4.84,t)-(TAU-perch)*bank
  const orbit=Math.cos(heading)-Math.cos(perch)
  const away=1-ease(4.03,5.58,t)
  const x0=keys(t,[[0,690],[3.64,690],[6.9,683],[12,676],[15.2,683],[17.92,715],[24,715]])
    +hover*6*Math.sin(1.35*t)
  const x=mix(614+71*orbit+17*pulse(t,3.56,.47),x0,cruise)
  const y=keys(t,[[0,441],[1.61,441],[2.67,316],[3.17,303],[3.69,319],[4.66,264],[5.93,282],
    [7.99,265],[10.33,278],[11.2,264],[14.89,267],[16.97,242],[18.37,271],[19.65,369],[20.45,414],[keyContact,441]])
    +hover*(6*Math.sin(2.234*t)+2.28*Math.cos(1.67*t))
  const size=keys(t,[[0,.275],[1.89,.275],[2.76,.224],[3.24,.258],[4.71,.516],[6.17,.494],[8.21,.54],[10.68,.538],
    [14.27,.582],[16.3,.516],[17.69,.395],[18.62,.249],[19.86,.302],[keyContact,.275]])
  // Three unhurried strokes on the way up, two strokes to brake.
  // The hindwings follow the leading edges by a fraction of a beat.
  const flap=(lag:number)=>{
    const x=t-lag
    const open=keys(x,[[-4,1.31],[-1.37,1.205],[0,1.26],[1.18,1.21],[1.56,1.36],[2.08,.023],[2.61,1.13],[3.09,.044],
      [3.68,1.16],[4.25,.093],[5.24,.38],[7.7,.058],[10.47,.11],[11.48,.016],[14.48,.08],
      [15.168,.32],[16.146,.08],[17.62,.996],[18.36,.082],[19.14,1.19],[20.04,.22],
      [20.94,1.27],[21.8,1.12],[23.5,1.27],[25,1.235]])
    return open+(.061-.051*display)*hover*Math.sin(5.04*x)
  }
  const angle=flap(0),lag=flap(.062)
  const roll=-.018*perched+cruise*keys(t,[[0,.19],[4.71,.203],[7.16,-.095],[10.27,-.027],[14.22,.013],[16.27,-.197],[19.03,.194]])+
    hover*.034*Math.sin(2.13*t)
  const yaw=cruise*keys(t,[[0,-.241],[4.22,-.241],[6.43,.19],[8.5,.014],[11.2,.078],[14.51,-.058],[16.84,.81],[17.42,1.03]])
  const pitch=mix(1.185+.22*perched-.186*pulse(t,2.56,.43)-.09*pulse(t,19.11,.55),
    .479-.28*display+.075*hover*Math.cos(2.02*t),pitchUp*(1-ease(17.21,18.76,t)))
  const twist=.033*hover*Math.sin(3.79*t)
  const tilt=.321*perched+away*.259*windowed(t,1.73,2.48,2.91,3.78)-.29*windowed(t,17.32,18.37,18.99,20.49)
  const cr=Math.cos(roll),sr=Math.sin(roll),cp=Math.cos(pitch),sp=Math.sin(pitch)
  const cy=Math.cos(yaw),sy=Math.sin(yaw),ch=Math.cos(heading),sh=Math.sin(heading)
  const ct=Math.cos(tilt),st=Math.sin(tilt)
  function rotate(lateral:number,axial:number,high:number):V{
    const span=ct*lateral-st*high,d=st*lateral+ct*high
    const a=ch*span-sh*axial,b=sh*span+ch*axial
    const u=cp*b-sp*d,v=sp*b+cp*d,k=cy*a+sy*v
    return [cr*k-sr*u,sr*k+cr*u,cy*v-sy*a]
  }
  const base=rotate(1,0,0),axis=rotate(0,1,0),normal=rotate(0,0,1)
  const profile=ease(.27,.79,Math.abs(base[2]))
  function plane(sign:number,hind:boolean){
    const fold=(hind?lag:angle)+sign*twist
    // As the wings close, their leading edges rake back over the
    // abdomen. Turn the spars in the folded plane about each socket.
    const sweep=sign*perched*(hind?.092:.504)
    const cs=Math.cos(sweep),ss=Math.sin(sweep),u=Math.cos(fold),v=sign*Math.sin(fold)
    const along=rotate(u*cs,ss,v*cs),chord=rotate(-u*ss,cs,-v*ss)
    const normal=rotate(-v,0,u)
    const hinge=30*sign,j=hind?14:-11
    const seat=(hind?6:-5)*ease(.35,.83,sign*base[2])
    const root=rotate(hinge,j,seat)
    return {along,axis:chord,normal,depth:along[2]*sign,hinge,j,root,near:base[2]*sign>.12}
  }
  return {x,y,size,base,axis,normal,plane,angle,hover,display,heading,profile}
}

export type Flight=ReturnType<typeof flight>
export const keyContact=20.87
export function keyPose(t:number){
  const contact=pulse(t,keyContact+.036,.05)
  return {x:531,y:456+1.25*contact,angle:.161-.011*contact}
}
