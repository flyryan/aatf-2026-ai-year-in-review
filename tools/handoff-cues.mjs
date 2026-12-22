// The moves between and inside the earlier chapters, read from the drawing.
// Each list is [film time, value]. The effects follow these curves.
import {april} from '../src/april/timing.ts'
import {after,before,speed,turn} from '../src/april/whip.ts'
import {cut,from,near,to} from '../src/february/handoff.ts'
import {flights} from '../src/overture/shadow.ts'

const follow=(a,b,value)=>Array.from({length:81},(_,i)=>{
  const t=a+(b-a)*i/80
  return [+t.toFixed(4),+value(t).toFixed(4)]
})
console.log(JSON.stringify({
  push:follow(from,to,near),knob:cut,
  whip:follow(april.rally-before,april.rally+after,t=>speed(t-april.rally)),
  // The door frame crosses the middle of the picture.
  post:follow(april.rally-before,april.rally+after,t=>turn(t-april.rally)).find(p=>p[1]>=.57)[0],
  shadows:flights.map(({at,run,from,to})=>({at,run,sides:[2*from[0]-1,2*to[0]-1].map(x=>Math.max(-.7,Math.min(.7,x)))}))
}))
