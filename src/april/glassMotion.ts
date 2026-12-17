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
  const cruise=windowed(t,4.02,5.53,14.26,16.74)
  const pitchUp=ease(3.76,4.89,t),bank=ease(14.32,19.34,t)
  // Turn in the plane of the desk, then pitch up to show the glass.
  // Angles stay unwrapped. Interpolation by the shortest arc would
  // silently remove the orbit between the perch and the close-up.
  const perch=1.97
  const departure=perch-(perch+TAU)*ease(1.62,4.84,t)
  // One turn on takeoff. On the way down the head leads the right
  // wing towards the key. No extra lap or reversal at the perch.
  const heading=departure+perch*bank
  const orbit=Math.cos(heading)-Math.cos(perch)
  const away=1-ease(4.03,5.58,t)
  const drift=hover*(1-ease(12.61,14.49,t))
  const x0=keys(t,[[0,690],[3.64,690],[6.9,683],[12,676],[14.51,683]])-crossing(t)+drift*6*Math.sin(1.35*t)
  const x=mix(614+71*orbit+17*pulse(t,3.56,.47),mix(x0,614,approach(t)),ease(4.02,5.53,t))
  const y=keys(t,[[0,441],[1.61,441],[2.67,302],[3.09,305],[3.57,346],[4.66,264],[5.93,282],
    [7.99,265],[10.33,278],[11.2,264],[14.66,267],[16.13,263]])
    +drift*(6*Math.sin(2.234*t)+2.28*Math.cos(1.67*t))
    +178*descent(t)-9*windowed(t,17.61,18.36,19.15,20.02)
  const size=keys(t,[[0,.275],[1.89,.275],[2.76,.224],[3.24,.258],[4.71,.516],[6.17,.494],[8.21,.54],[10.68,.538],
    [14.27,.582],[16.3,.489],[18.27,.337],[keyContact,.275]])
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
  const roll=-.018*perched+cruise*keys(t,[[0,.19],[4.71,.203],[7.16,-.095],[10.27,-.027],[14.22,.013]])+
    drift*.034*Math.sin(2.13*t)+.163*windowed(t,14.54,16.87,17.95,20.53)
  const yaw=cruise*keys(t,[[0,-.241],[4.22,-.241],[6.43,.19],[8.5,.014],[11.2,.078],[14.51,-.058]])
  const pitch=mix(1.185+.22*perched-.48*windowed(t,1.91,2.58,3.61,4.45),
    .479-.28*display+.075*drift*Math.cos(2.02*t),pitchUp*(1-ease(15.37,18.92,t)))
  const twist=.033*hover*Math.sin(3.79*t)
  const tilt=.321*perched+away*.259*windowed(t,1.73,2.48,2.91,3.78)+.218*windowed(t,15.08,17.12,19.06,20.78)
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
    const rake=mix(.79*profile*ease(.2,1.1,fold),1,perched)
    const sweep=sign*rake*(hind?.092:.504)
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
export function keyPose(t:number){
  const contact=pulse(t,keyContact+.036,.05)
  return {x:531,y:456+1.25*contact,angle:.161-.011*contact}
}
