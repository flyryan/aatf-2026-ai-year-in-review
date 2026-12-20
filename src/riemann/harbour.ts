import {type Vec} from './origami.ts'
import {road} from './causeway.ts'

// The deck and its reflection both enter the city through the same arch.
// On the flight in, the pairs of lanterns open out in perspective.
export const quay=1716
export const inlet=960
export const bay=54
export const bays=(quay-inlet)/bay
export const half=5.8
export const collar=.684
export const pylons=Array.from({length:bays/2+1},(_,i)=>{
  const arrival=i===bays/2
  const s=inlet+bay*2*i
  const h=arrival?52:i%2?23:12
  const r=arrival?5.6:i%2?2.65:1.88
  const width=arrival?13.8:half+r*.71
  const foot=(side:number)=>road(s,side*width)
  const top=(side:number)=>road(s,side*width,h)
  return {s,r,width,h,arrival,foot,top}
})
export type Pylon=typeof pylons[number]
export function terminal(side:number,u:number,offset=0,fore=0):Vec{
  const {width,h}=pylons[pylons.length-1]
  const a=u*Math.PI*.5
  return road(quay+fore,side*Math.cos(a)*(width+offset),h*.265+(width*1.24+offset)*Math.sin(a))
}
export function cable(i:number,side:number,u:number,d=0):Vec{
  const a=pylons[i],b=pylons[i+1]
  const sag=3.26+(collar*a.h-3.26)*(1-u)**2+(collar*b.h-3.26)*u**2
  const width=a.width+(b.width-a.width)*u
  return road(a.s+u*(b.s-a.s),side*width,sag+d)
}
