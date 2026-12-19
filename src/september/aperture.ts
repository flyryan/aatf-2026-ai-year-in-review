import {type Point,ease,mix} from '../overture/paint.ts'
import {travel} from './camera.ts'

// Work in the hospital's coordinate system. The lit window, the ray
// through the middle of the loupe and the original scan share a point.
export const pane:Point=[270,301]
export const scanY=(x:number,t:number)=>mix(137,pane[1]-.00147*(pane[0]-300)**2,
  ease(192.49,195.71,t))+.00147*(x-300)**2

export function focus(t:number,phone:boolean,space:number){
  const spread=ease(195.735,196.592,t)
  const depth=ease(195.69,197.42,t)
  // A narrow phone has to fit both the optics and Skunky’s profile.
  const r=Math.min(phone?68:73,space*(phone?.222:.269))
  const x=phone?Math.max(0,40-.122*space):0
  const radius=spread*(r+1.5*ease(196.5,199.96,t))
  const magnification=travel(t,[[195.69,1],[196.43,1.89],[197.41,2.43],[200,2.63]])
  // First focus on the glass in front of the building, then resolve
  // the open shackle behind it. The lock itself never changes state.
  const reveal=ease(196.018,196.874,t)
  const height=travel(t,[[195.86,1.32],[196.973,1.694],[199.96,1.79]])
  const sweep=ease(196.37,198.37,t)
  return {x:x*depth,y:-(phone?31:22)*depth,radius,magnification,reveal,height,sweep}
}
