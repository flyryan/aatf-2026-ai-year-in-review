import {mix,smooth} from '../../stage/math.ts'

// Where `swirl` becomes this station. Its lights hang in the air, lean towards the
// visitor and turn. They sink along their own axis onto black water and take it with
// them. Both stations read this, so that lights and water agree. Seconds of `pool`,
// metres of the place that both share.
const hung=[0,3.1,-15.5] as const,lean=.36
// Where the axis meets the water: the eye of the whirlpool.
export const eye=[0,0,hung[2]-hung[1]*Math.tan(lean)] as const
export const sunk=(t:number)=>smooth(-1,.8,t)
export const middle=(t:number):[number,number,number]=>[0,mix(hung[1],0,sunk(t)),mix(hung[2],eye[2],sunk(t))]
export const leaning=(t:number)=>lean*(1-sunk(t))
// The water sinks in the middle while it turns, and fills up again.
export const filled=2
const from=[-1,.6] as const,to=[1,filled] as const
export const opened=(t:number)=>smooth(...from,t)*(1-smooth(...to,t))
const f=(x:number)=>x.toFixed(2)
export const dent=`
float opened(float t){return smoothstep(${f(from[0])},${f(from[1])},t)*(1.-smoothstep(${f(to[0])},${f(to[1])},t));}
// How high the water stands so many metres from the middle.
float dent(float r,float t){return -2.4*opened(t)/(1.+r*r/.9);}
`
// How far the whole has turned since the join, counterclockwise from above, in radians.
// It comes over with the speed of the lights and runs out while the water fills up.
export const speed=.9
export function turned(t:number){
  const from=.8,long=1.8,x=Math.min(1,Math.max(0,(t-from)/long))
  return speed*(Math.min(t,from)+long*(x-x**3+x**4/2))
}
