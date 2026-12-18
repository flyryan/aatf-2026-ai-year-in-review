import {ease,type Point} from '../overture/paint.ts'
import {may} from './timing.ts'

// A,B,C along the fixed bottom rail. D,E,F move with one rigid top
// rail. Each pivot arm has length one. B-D and C-E reach length one
// together at exactly 30° from vertical. The small board illustrates
// the definition of the problem, not the asymptotic counterexample.
export const edges:Point[]=[[0,1],[1,2],[2,5],[5,4],[4,3],[3,0],[1,4],[1,3],[2,4]]
export const tiltAt=(t:number)=>30*ease(may.tilt-may.compass,may.lock-may.compass,t)
export function pins(degrees:number):Point[]{
  const angle=degrees*Math.PI/180
  const dx=Math.sin(angle),dy=Math.cos(angle)
  return Array.from({length:6},(_,i)=>[i%3-1+(i<3?0:dx),i<3?.5:.5-dy])
}
export function unitPairs(points:Point[]){
  let count=0
  for(const [i,[x,y]] of points.entries())for(let j=0;j<i;j++){
    const [a,b]=points[j]
    if(Math.abs(Math.hypot(x-a,y-b)-1)<1e-10)count++
  }
  return count
}

export const spacing=104,mx=589,my=477,slant=.318,yaw=.273
// Registration measured on the two paw cels, in half-size pixels.
// The pose follows the tips, first about the left socket and then
// about both. Neither foot of the compass ever slips on the mat.
export function placement(t:number){
  const approach=ease(0.12,2.36,t),lift=ease(3.89,5.51,t)
  const u=Math.cos(yaw),v=Math.sin(yaw)
  const span=spacing*Math.hypot(u,slant*v)
  const angle=Math.atan2(slant*v,u)-.226*(1-ease(2.36,3.38,t))+.079*lift
  const leftX=mx+spacing*(-u+v*.5)-31*(1-approach)-17*lift
  const leftY=my+slant*spacing*(-v-u*.5)-1-55*(1-approach)-89*lift
  const x=leftX+Math.cos(angle)*span/2+135*Math.sin(angle)
  const y=leftY+Math.sin(angle)*span/2-135*Math.cos(angle)
  return {x,y,angle,span,leftX,leftY}
}
