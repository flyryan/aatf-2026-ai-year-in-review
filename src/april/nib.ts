import {type Point,ease,mix} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'

// A pencil never follows a separate path from its mark. Sample the three
// inked numbers once, then advance both the graphite and nib by arc length.
export type Stroke={start:number,end:number,points:Point[],lengths:number[],length:number}
function write(start:number,end:number,startPoint:Point,...curves:number[][]):Stroke{
  const points=[startPoint],lengths=[0]
  let length=0
  for(const [a,b,c,d,x,y] of curves){
    const [px,py]=points.at(-1)!
    for(let i=1;i<=20;i++){
      const u=i/20,v=1-u
      const to:Point=[v**3*px+3*v*v*u*a+3*v*u*u*c+u**3*x,v**3*py+3*v*v*u*b+3*v*u*u*d+u**3*y]
      const last=points.at(-1)!
      length+=Math.hypot(to[0]-last[0],to[1]-last[1])
      points.push(to);lengths.push(length)
    }
  }
  return {start,end,points,lengths,length}
}
export const strokes=[
  write(1.42,1.835,[253,71],[217,84,205,139,232,139],[264,138,258,94,232,106],[227,108,222,112,219,119]),
  write(2.43,2.563,[64,313],[68,308,79,300,82,295],[80,319,79,346,80,358]),
  write(2.611,2.924,[121,297],[100,281,89,359,111,358],[138,358,146,289,120,296]),
  write(3.55,3.68,[329,313],[336,309,343,299,347,294],[345,318,345,346,344,359]),
  write(3.732,4.028,[375,297],[374,308,371,314,368,325],[402,304,414,350,384,357],[374,359,368,354,364,349]),
  write(4.065,4.177,[375,296],[384,297,396,295,404,293])
]

export function point(stroke:Stroke,t:number):Point{
  const s=stroke.length*sat((t-stroke.start)/(stroke.end-stroke.start))
  let i=1
  while(i<stroke.points.length-1&&stroke.lengths[i]<s)i++
  const k=(s-stroke.lengths[i-1])/(stroke.lengths[i]-stroke.lengths[i-1])
  const [x,y]=stroke.points[i-1],[u,v]=stroke.points[i]
  return [mix(x,u,k),mix(y,v,k)]
}
export const gone=5.12
// What stands still with reduced motion: the last number is written, and his
// paw has just cleared it.
export const held=4.5
// He writes with his left paw, so the pencil comes in and goes out on the
// left. It is below the page before the first line joins two numbers.
export function pencilAt(t:number){
  let at=0,from:Point=[-128,426]
  for(const s of strokes){
    if(t<s.start){
      // From one digit of a number to the next there is no time to lift high.
      const u=ease(at,s.start,t),lift=Math.sin(Math.PI*u)*Math.min(1,(s.start-at)/.4)
      return {tip:[mix(from[0],s.points[0][0],u)-lift*13,mix(from[1],s.points[0][1],u)-lift*28] as Point,lift}
    }
    if(t<=s.end)return {tip:point(s,t),lift:0}
    at=s.end;from=s.points.at(-1)!
  }
  const out=ease(at,gone,t)
  return {tip:[mix(from[0],212,out),mix(from[1],760,out)-19*Math.sin(Math.PI*Math.sqrt(out))] as Point,lift:ease(at,at+.22,t)}
}
// The painted arm: its size, the graphite tip, the lower end of the painting, and
// the elbow, which bends between two rows of plain fur. His paw is as large on the
// sheet as in the closing, so little more than a short forearm fits below it, and
// his elbow points out to the left.
export const pen={width:1070,height:1935,tip:[1061,111],foot:[291,841],elbow:{x:222,from:1040,to:1340}} as const
export function penAt(t:number){
  const {tip:[x,y],lift}=pencilAt(t)
  // He sits below the page. For the 6 he reaches up and his arm opens. The further
  // down he writes, the more it folds, for his shoulder doesn't sink with his paw.
  const bend=.06-.16*Math.tanh((y-95)/170)+.0003*(x-230)
  return {x,y,lift,size:.356*(1+.04*lift),turn:.03+.0004*(x-242)+.0002*(y-105)+.07*lift+.009*Math.sin(9*t),bend}
}
export const factors=[
  {n:2,at:5.18,start:[209,145],end:[125,276],label:[131,197],color:'#b3311e'},
  {n:3,at:6.16,start:[260,146],end:[346,275],label:[336,194],color:'#13676d'},
  {n:5,at:7.14,start:[158,330],end:[311,330],label:[234,372],color:'#98611c'}
] as const
