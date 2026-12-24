import {Vector3} from 'three'
import {ground} from '../../opus/land.ts'
import {scene} from './clock.ts'
import type {V3} from './place.ts'

// The paper camera of the scene view, in the town's own units: where it is set
// down, and the three marks it goes to: in to the bridge, round to the school, and
// back to where our own way down the street begins.
type Mark=readonly [eye:V3,at:V3,fov:number]
const wide:readonly Mark[]=[
  [[-5.4,3.5,12.4],[2.2,1.1,.2],38],
  [[-2.4,2.3,5.1],[2.5,.8,1.6],38],
  [[.3,3.3,4.2],[-1.8,1.5,-3.4],38],
  [[2.2,2.7,15.2],[4.6,2.1,-1],46]
]
const tall:readonly Mark[]=[
  [[-5.0,4.0,13.2],[2.2,1.3,.2],44],
  [[-2.7,2.8,6.0],[2.5,.9,1.6],44],
  [[.4,3.6,5.4],[-1.8,1.6,-3.4],44],
  [[.3,3.4,15.8],[4.6,2.6,-1],58]
]
const ease=(x:number)=>{const k=Math.max(0,Math.min(1,x));return k*k*k*(k*(k*6-15)+10)}
// How far a way swings out to the side between two marks, and how far up: over
// the roofs, never through them, and in a wide picture never behind the card.
const swing={wide:[0,.5,.1],tall:[0,.5,-1.2]},over={wide:[.5,.5,.5],tall:[.5,.5,1.1]}
export interface Shot{eye:Vector3,at:Vector3,fov:number,aspect:number}
export const go=(t:number)=>scene.moves.reduce((s,m)=>s+ease((t-m)/scene.takes),0)
export function along(u:number,high:boolean):Shot{
  const m=high?tall:wide,to=swing[high?'tall':'wide'],arc=over[high?'tall':'wide'],i=Math.min(2,Math.floor(u)),k=u-i,[a,b]=[m[i],m[i+1]]
  const eye=new Vector3(...a[0]).lerp(new Vector3(...b[0]),k),at=new Vector3(...a[1]).lerp(new Vector3(...b[1]),k)
  const way=new Vector3(b[0][0]-a[0][0],0,b[0][2]-a[0][2]).normalize()
  eye.x+=-way.z*to[i]*4*k*(1-k);eye.z+=way.x*to[i]*4*k*(1-k)
  eye.y+=arc[i]*4*k*(1-k)
  return {eye,at,fov:a[2]+(b[2]-a[2])*k,aspect:high?1.1:16/9}
}
export const shot=(t:number,high:boolean)=>along(go(t),high)
// The floor of the hall begins where the sheet ends.
export const floor=(x:number,z:number)=>Math.abs(x)<18&&Math.abs(z)<11.52?ground(x,z)+.02:-.06
