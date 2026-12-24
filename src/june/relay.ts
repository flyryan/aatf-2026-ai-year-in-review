import {type Point,ease,mix} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import type {Vec} from '../may/folding.ts'
import {events} from './timing.ts'

// The camera of the painted console, solved from the four corners of its
// enamel inset. x runs along the panel, y down its slope and z straight out
// of it, all in the same unit. Whatever stands on the panel uses this space.
export const face={width:520,height:371.3} as const
const origin=[58.748,-60.582,1469.165],focus=1680.5
const across=[.85358,-.13743,.50250],down=[.34388,.87322,-.34530],out=[.39134,-.46754,-.79262]
export function onPanel(x:number,y:number,z=0):Point{
  const [a,b,d]=origin.map((o,i)=>o+x*across[i]+y*down[i]+z*out[i])
  return [500+focus*a/d,375+focus*b/d]
}
// How large one unit appears at a point. The far end of the row is smaller.
export const sizeAt=(x:number,y:number,z=0)=>focus/(origin[2]+x*across[2]+y*down[2]+z*out[2])

// One lamp stands for many training jobs. Twenty-one columns come back one
// by one, on the twenty-one relay clicks of the score.
export const clock={x:197,y:-109,r:50} as const
export const bus=47
export const columns=Array.from({length:21},(_,i)=>{
  const x=-234+23.4*i,restore=events.flow+.125*i
  const lamps=Array.from({length:8},(_,j)=>({x,y:22-21.6*j,j,
    fail:1.62+.42*rand(i*91+j*16)+.013*i,restore:restore+.021*j}))
    .filter(p=>Math.hypot(p.x-clock.x,p.y-clock.y)>clock.r+13)
  return {x,restore,lamps}
})

// Claude turns one setting off at a time, looks, and turns it on again.
// Each try falls on a beat. The sixth is the debug flag, and stays off.
export const settings=Array.from({length:8},(_,i)=>({x:-203+58*i,y:107,debug:i===5}))
export const tries=[2.55,2.967,3.383,3.8,4.217] as const
const swing=.095
export function lever(t:number,i:number){
  if(settings[i].debug)return 1-2*ease(events.toggle-.12,events.toggle+.012,t)
  const at=tries[i]
  return at===undefined?1:1-2*(ease(at-swing,at,t)-ease(at+.2,at+.2+swing,t))
}
// Where Claude is looking, and since when the search has been running.
export function search(t:number){
  const stops=[...tries,events.toggle-.17]
  let x=settings[0].x
  for(let i=1;i<stops.length;i++)x=mix(x,settings[i].x,ease(stops[i]-.19,stops[i]-.03,t))
  return {x,on:ease(2.24,2.46,t)}
}
// The hands go from ten to twelve while Claude looks.
export const hours=(t:number)=>10+2*linear(tries[0]-.2,events.toggle,t)
export function linear(a:number,b:number,t:number){return Math.max(0,Math.min(1,(t-a)/(b-a)))}

export const tilt=.47,reach=47,pivot=9
export function handle(i:number,t:number):{base:Vec,tip:Vec}{
  const {x,y}=settings[i],a=tilt*lever(t,i)
  return {base:[x,y,pivot],tip:[x,y-reach*Math.sin(a),pivot+reach*Math.cos(a)]}
}
