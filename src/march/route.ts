import {type Point, ease, mix, pulse} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'

// Distances are measured on the top plane of the model, before projection.
// Both islands share the exact tangent of the rotating section of track.
export const cx=665,cy=266,foreshorten=.652,span=95
export const bearing=-.713
const ux=Math.cos(bearing),uy=Math.sin(bearing)
export const seat=(sign:number):Point=>[cx+sign*span*ux,cy+sign*span*uy*foreshorten]
export const project=([u,v]:Point):Point=>[cx+u,cy+v*foreshorten]
export const ground=([x,y]:Point):Point=>[x-cx,(y-cy)/foreshorten]
const tangent=(d:number):Point=>[cx+d*ux,cy+d*uy*foreshorten]
const start:Point=[461,290],end:Point=[839,194]
export const legs:Point[][]=[
  [start,[507,334],tangent(-span-56),seat(-1)],
  [seat(-1),tangent(-30),tangent(30),seat(1)],
  [seat(1),tangent(span+38),[777,222],[819,233]],
  [[819,233],[875,248],[896,187],end]
]

export type Sample={pt:Point,dist:number}
function sample(seg:Point[]){
  const [[x,y],[a,b],[d,e],[z,w]]=seg.map(ground)
  let prev:Point|undefined,len=0
  const path:Sample[]=[]
  for(let i=0;i<=92;i++){
    const u=i/92,v=1-u
    const f=(p:number,q:number,r:number,s:number)=>v*v*v*p+3*v*v*u*q+3*v*u*u*r+u*u*u*s
    const pt:Point=[f(x,a,d,z),f(y,b,e,w)]
    if(prev)len+=Math.hypot(pt[0]-prev[0],pt[1]-prev[1])
    path.push({pt,dist:len})
    prev=pt
  }
  return {path,len}
}
const legsByDistance=legs.map(sample)
export const approach=legsByDistance[0].len
export const stop=approach-23
export const distance=legsByDistance.reduce((s,l)=>s+l.len,0)
export function pointAt(travel:number):Point{
  let d=Math.max(travel,0)
  for(const leg of legsByDistance){
    if(d>leg.len){d-=leg.len;continue}
    const pts=leg.path
    let i=1
    while(i<pts.length-1&&pts[i].dist<d)i++
    const {pt:a,dist:a0}=pts[i-1],{pt:b,dist:b0}=pts[i]
    const u=sat((d-a0)/(b0-a0))
    return project([mix(a[0],b[0],u),mix(a[1],b[1],u)])
  }
  return [...end]
}
export const bridgeTurn=(t:number)=>(1-Math.cos(Math.PI*sat(t/.9)))/2
export const approachAt=(t:number)=>stop*sat(t/1.68)**1.58-4.2*pulse(t,1.746,.034)
export const crossingSeconds=2.65
export const crossingAt=(t:number)=>mix(stop,distance,ease(0,crossingSeconds,t))
export type Performance={t:number,travel:number,turn:number,finish:number}
export function scripted(t:number,reduced=false):Performance{
  if(reduced)t=t<2.8?.7:t<4.85?3.33:t<7.65?6.19:10.82
  return {
    t,travel:t<5?approachAt(t-1.12):crossingAt(t-5),
    turn:bridgeTurn(t-3.92),finish:Math.max(0,t-7.65)
  }
}
