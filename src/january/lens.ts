import {ease,mix,type Point} from '../overture/paint.ts'

// World units are meters. +z is down the trail and +y is up. All the props,
// ground scanlines and the sails use this lens, including the postcard.
export type Lens=ReturnType<typeof camera>
export function lane(z:number){
  return .64*Math.sin(z*.43-1.5)+.27*Math.sin(z*.83-.9)+.5*ease(20,28,z)
}
export const widthAt=(z:number)=>.924+.06*Math.cos(2.7*z)+.09*Math.sin(z*.71)
export const cliff=(z:number)=>-.71-.324*z-.43*Math.sin(.42*z)-.16*Math.cos(z*1.8)
export function camera(w:number,h:number,seconds:number){
  const r=w/h, small=1-ease(.74,1.54,r)
  const k=ease(3.17,4.51,seconds)
  const u=(seconds-3.17)*k/6.83
  const drift=ease(0,1,Math.max(0,u))
  const narrow=1-ease(.39,.66,r)
  const z=Math.max(0,u)*8.78+1.27*drift
  const x=.12+lane(7+z)*.34
  const y=2.29+.046*k*Math.sin(z*2.25)+.44*drift
  const f=h*mix(1.16,.806,small)*(1-narrow*.115)
  const hy=h*(mix(.605,.688,small)+.03*drift)
  const front=w*(mix(.721,.554,small)-.021*drift)
  const size=(Z:number)=>f/(Z-z)
  const p=(X:number,Y:number,Z:number):Point=>{
    const k=size(Z)
    return [front+(X-x)*k,hy+(y-Y)*k]
  }
  return {w,h,x,y,z,f,hy,front,small,p,size,drift}
}
