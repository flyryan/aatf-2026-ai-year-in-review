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
  if(t<6)return 4.26
  if(t<11)return 9.6
  return t<16?14.74:21.83
}

// Long lenses keep the window still as four rigid brass spars hinge
// around the thorax. Rotate in three axes before orthographic projection.
type V=[number,number,number]
export function flight(t:number){
  const takeoff=ease(1.48,3.97,t),hover=takeoff-ease(18.51,20.87,t)
  const display=windowed(t,4.66,7.89,14.68,18.69)
  const bank=windowed(t,15.43,17.73,18.1,20.92)
  const still=ease(20.88,22.96,t)
  const flap=(lag:number)=>{
    const x=t-lag
    const active=windowed(x,1.22,2.28,4.08,5.59)
    const brake=windowed(x,17.05,18.86,19.9,20.85)
    const open=keys(x,[[0,1.15],[.427,1.18],[.96,.476],[1.57,.886],[2.32,.55],
      [4.05,.25],[5.24,.38],[7.7,.058],[10.47,.11],[11.48,.016],[14.48,.08],
      [15.168,.32],[16.146,.08],[17.93,.33],[19.71,.51],[19.96,.88],[20.35,.35],[20.87,1.01],
      [21.76,.751],[22.9,.54],[24,.68]])
    return open+active*(.37*Math.cos(TAU*(x-2.31)/.466))
      +brake*(.292*Math.cos(TAU*(x-19.95)/.571))
      +(.061-.051*display)*hover*Math.sin(5.04*x)
  }
  const angle=flap(0),lag=flap(.049)
  const x=keys(t,[[0,660],[1.56,660],[3.64,690],[6.9,683],[12,676],
    [15.2,683],[17.92,715],[20.88,623],[24,623]])+hover*6*Math.sin(1.35*t)
  const y=keys(t,[[0,441],[1.43,441],[2.78,344],[4.28,264],[5.93,282],
    [7.99,265],[10.33,278],[11.2,264],[14.89,267],[16.97,242],[18.5,296],
    [19.79,362],[20.53,411],[20.875,441],[24,441]])+hover*(6*Math.sin(2.234*t)+2.28*Math.cos(1.67*t))
  const size=keys(t,[[0,.283],[1.36,.283],[4.22,.537],[6.17,.494],[8.21,.54],[10.68,.538],
    [14.27,.582],[16.3,.516],[18.11,.456],[20.87,.283],[24,.283]])
  const roll=keys(t,[[0,.19],[1.45,.19],[3.71,.168],[4.71,.203],[7.16,-.095],[10.27,-.027],
    [14.22,.013],[16.27,-.197],[19.03,.194],[20.87,.19],[24,.19]])+hover*.034*Math.sin(2.13*t)
  const yaw=keys(t,[[0,-.7],[1.6,-.7],[4.22,-.241],[6.43,.19],[8.5,.014],[11.2,.078],
    [14.51,-.058],[16.84,.81],[17.42,1.03],[19.37,-.55],[20.87,-.7],[24,-.7]])
  const pitch=mix(1.102,.479,hover)-.28*display+.075*hover*Math.cos(2.02*t)+.223*bank-.073*still
  const twist=.033*hover*Math.sin(3.79*t)
  const cr=Math.cos(roll),sr=Math.sin(roll),cp=Math.cos(pitch),sp=Math.sin(pitch)
  const cy=Math.cos(yaw),sy=Math.sin(yaw)
  function rotate(a:number,b:number,d:number):V{
    const u=cp*b-sp*d,v=sp*b+cp*d,k=cy*a+sy*v
    return [cr*k-sr*u,sr*k+cr*u,cy*v-sy*a]
  }
  const base=rotate(1,0,0),axis=rotate(0,1,0),normal=rotate(0,0,1)
  function plane(sign:number,hind:boolean){
    const fold=(hind?lag:angle)+sign*twist
    const along=rotate(Math.cos(fold),0,sign*Math.sin(fold))
    const normal=rotate(-sign*Math.sin(fold),0,Math.cos(fold))
    return {along,axis,normal,depth:along[2]*sign}
  }
  return {x,y,size,base,axis,normal,plane,angle,hover,display,bank,twist}
}

export type Flight=ReturnType<typeof flight>
export const keyContact=20.87
export function keyPose(t:number){
  const contact=pulse(t,keyContact+.036,.05)
  return {x:531,y:456+1.25*contact,angle:.161-.011*contact}
}
