import {pose} from '../september/firefly.ts'
import {TAU} from '../stage/math.ts'

export const insectScale=3.1
// A 3-D helix seen through the jar. Face along the tangent, turning
// through the viewer once on every pass. The wings never cross the glass.
export function specimen(t:number){
  const s=t-5,theta=1.32*s+.19*Math.sin(1.9*s)-1.82
  const angularRate=1.32+.361*Math.cos(1.9*s)
  const r=23.4,cy=7*Math.cos(1.94*s)+9*Math.cos(.86*s)
  const climb=13.58*Math.sin(1.94*s)+7.74*Math.sin(.86*s)
  const pitch=Math.atan2(climb,angularRate*r)*.72
  return pose([r*Math.cos(theta),cy,r*Math.sin(theta)],[theta+Math.PI/2,pitch,-.26+.083*Math.sin(2*s)],
    0,s*TAU*4.67+.42*Math.sin(4*t),[0,0,270])
}
