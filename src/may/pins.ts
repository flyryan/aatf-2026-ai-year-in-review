import {ease,type Point} from '../overture/paint.ts'
import {may} from './timing.ts'

// A,B,C along the fixed bottom rail. D,E,F move with one rigid top
// rail. Each pivot arm has length one. B-D and C-E reach length one
// together at exactly 30° from vertical. The small board illustrates
// the definition of the problem, not the asymptotic counterexample.
export const edges:Point[]=[[0,1],[1,2],[2,5],[5,4],[4,3],[3,0],[1,4],[1,3],[2,4]]
export const tiltAt=(t:number)=>30*ease(may.tilt,may.lock,t)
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
