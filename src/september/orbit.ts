import {ease,TAU,type Point} from '../overture/paint.ts'

// Angles are the share of a full revolution, measured from a common
// meridian fixed to the brass scales. Only the instrument precesses.
export const trials=[
  {name:'GPT-6 Sol',score:.276,cost:12.18,begin:182.14,stop:184},
  {name:'GPT-6.1 Sol',score:.57,cost:5.47,begin:184.12,stop:186.5}
] as const
export const sweep=(i:number,t:number)=>trials[i].score*ease(trials[i].begin,trials[i].stop,t)
export type Projection={p:Point,depth:number,k:number}

export function track(roll:number,pitch:number,yaw:number){
  const ca=Math.cos(roll),sa=Math.sin(roll)
  const cb=Math.cos(pitch),sb=Math.sin(pitch)
  const cy=Math.cos(yaw),sy=Math.sin(yaw)
  return (r:number,phase:number):Projection=>{
    const theta=phase*TAU
    const u=r*Math.cos(theta),v=r*Math.sin(theta),z=v*sb
    const x=ca*u-sa*v*cb,y=sa*u+ca*v*cb
    const depth=cy*z-sy*x
    const k=555/(555-depth)
    return {p:[k*(cy*x+sy*z),k*y],depth,k}
  }
}
