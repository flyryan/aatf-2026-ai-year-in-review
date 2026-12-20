import {type Point,ease,mix} from '../overture/paint.ts'
import {travel} from './camera.ts'

// Work in the hospital's coordinate system. The lit window, the ray
// through the middle of the loupe and the original scan share a point.
export const pane:Point=[280.5,273]
export const scanY=(x:number,t:number)=>mix(137,pane[1]-.00147*(pane[0]-300)**2,
  ease(192.49,195.71,t))+.00147*(x-300)**2

export function focus(t:number,phone:boolean,space:number){
  const spread=ease(195.735,196.592,t)
  // A narrow phone has to fit both the optics and Skunky’s profile.
  const r=Math.min(phone?68:73,space*(phone?.222:.269))
  const radius=spread*(r+1.5*ease(196.5,199.96,t))
  const magnification=travel(t,[[195.69,1],[196.43,1.89],[197.41,2.43],[200,2.63]])
  // Centre the loupe on the same dark pane for the whole scan. The
  // breach is present before inspection, centred on the shield's equator.
  const reveal=ease(195.945,196.677,t)
  const beam=mix(-83,83,ease(196.37,198.37,t))
  const found=ease(-9,11,beam)
  return {radius,magnification,reveal,beam,found}
}
