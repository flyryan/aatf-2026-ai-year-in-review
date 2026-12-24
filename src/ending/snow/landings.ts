import {few,hallFlake,touch} from './fall.ts'

// For the pool: where the real flakes of this station touch its water. In the
// pool's own space and time; its origin stands 25.6 m further on and its clock
// begins at 32 s.
export interface Landing{readonly x:number,readonly z:number,readonly t:number}
export const landings:readonly Landing[]=Array.from({length:few},(_,i)=>touch(hallFlake(i)))
  .map(l=>({x:l.x,z:l.z+25.6,t:l.t-32}))
  .filter(({x,z,t})=>Math.abs(x)<5&&z<3&&z>-5.5&&t>-1.6&&t<4.5)
  .sort((a,b)=>a.t-b.t)
