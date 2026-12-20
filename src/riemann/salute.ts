import {type C,type Point} from '../overture/paint.ts'
import {track} from './light.ts'

// Two joints on the three-quarter rear pose. The light leaves a toe of
// the paw in the same coordinate system that draws the arm and sleeve.
export const shoulder:Point=[477.5,255.5],elbow:Point=[498,307.5]
const finger:Point=[535.75,373]
export const lift=(t:number)=>track(t,[
  [138.35,0],[139.09,.028],[139.63,-.124,-.36],[140.049,-.196],
  [140.411,-.131,.204],[141.253,-.031,.027],[142.86,-.084],[144.2,-.023]
])
export const bend=(t:number)=>track(t,[
  [138.8,0],[139.286,.041],[139.716,-.367,-1.146],[139.97,-.573],
  [140.12,-.507,.63],[140.756,-.061,.264],[141.237,.015],[142.7,-.07],[144.1,.01]
])
export function pivot(c:C,[x,y]:Point,a:number){
  c.translate(x,y);c.rotate(a);c.translate(-x,-y)
}
export function joint([x,y]:Point,[a,b]:Point,r:number):Point{
  const s=Math.sin(r),c=Math.cos(r)
  return [a+(x-a)*c-(y-b)*s,b+(x-a)*s+(y-b)*c]
}
export function hand(t:number){
  return joint(joint(finger,elbow,bend(t)),shoulder,lift(t))
}

export function sparkOnArm(t:number,u:number):Point{
  const b=joint(elbow,shoulder,lift(t))
  const a=joint([502.3,287.2],shoulder,lift(t))
  const c=hand(t)
  // Start in the eyelet above the elbow. The pulse rolls down the
  // forearm to the fingertip, even while both joints are turning.
  const k=1-u
  const d:Point=[b[0]+3,b[1]-6]
  return [a[0]*k*k+2*k*u*d[0]+c[0]*u*u,a[1]*k*k+2*k*u*d[1]+c[1]*u*u]
}
