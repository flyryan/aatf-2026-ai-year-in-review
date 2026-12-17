import {mix,keys,ease,pulse} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'

export const lastDrive=3.58
export const catchTime=4.04

// The table is the plane of contact. x and floor are points in its
// projection, z is the height above the felt. The first shot is already
// under way. Every change of impulse after it has a sound in the score.
export const returns=[
  {t:0,x:435,floor:388,z:0,r:9.65,hit:'in flight'},
  {t:.62,x:162,floor:421,z:96,r:11,hit:'player'},
  {t:1.15,x:620,floor:374,z:0,r:9.12,hit:'table'},
  {t:1.57,x:775,floor:354,z:88,r:8.42,hit:'ace'},
  {t:2.11,x:331,floor:409,z:0,r:10.26,hit:'table'},
  {t:2.54,x:164,floor:433,z:103,r:11.35,hit:'player'},
  {t:3.03,x:608,floor:359,z:0,r:8.95,hit:'table'},
  {t:lastDrive,x:806,floor:360,z:105,r:9.02,hit:'ace'}
] as const

export function flightAt(t:number){
  const i=returns.findLastIndex(p=>p.t<t)
  const a=returns[Math.max(0,Math.min(returns.length-2,i))]
  const b=returns[returns.indexOf(a)+1]
  const dt=b.t-a.t,u=sat((t-a.t)/dt)
  // Start as the ball takes off from the near side, before the first hit.
  const z=mix(a.z,b.z,u)+(a.t===0?655:928)*dt*dt*u*(1-u)
  const x=mix(a.x,b.x,u),floor=mix(a.floor,b.floor,u),r=mix(a.r,b.r,u)
  return {x,y:floor-r-z,r,z,floor}
}

// Pose keys include the wind-up as well as the follow-through. The blade
// passes its contact point in motion rather than stopping on the ball.
export function playerAt(t:number){
  const swing=(s:number)=>ease(s-.129,s+.106,t)-ease(s+.106,s+.38,t)
  const f=swing(.62)+swing(2.54)
  const ready=ease(.22,.54,t)+ease(1.97,2.46,t)-ease(.83,1.49,t)-ease(2.83,3.72,t)
  const x=141-42*ready+75*f
  const y=keys(t,[[0,311],[.37,342],[.52,331],[.74,297],[1.37,329],[1.92,323],[2.4,348],[2.642,289],[3.43,334],[4.78,320]])
  const angle=.026+.177*ready-.332*f
  const stroke=(at:number)=>ease(at-.233,at+.026,t)-ease(at+.06,at+.48,t)
  // Seen from overhead, +x is across the table and +z is toward us.
  // One clockwise turn around the vertical carries the paddle AND grip.
  const yaw=.433+.187*ready+.424*(stroke(.62)+stroke(2.54))
  const a=Math.cos(angle),b=Math.sin(angle),u=Math.cos(yaw),v=Math.sin(yaw)
  const elevation=.117,co=Math.cos(elevation),si=Math.sin(elevation)
  const project=(x:number,y:number,z:number):[number,number,number]=>{
    const right=a*x-b*y,down=b*x+a*y
    const depth=v*right+u*z
    return [u*right-v*z,co*down+si*depth,co*depth-si*down]
  }
  return {x,y,angle,k:.334+.012*ready,yaw,project}
}

export function robotAt(t:number){
  const hit=ease(1.485,1.706,t)-ease(1.71,2.19,t)
  // The second stroke catches the rising ball on the red rubber. Open
  // the blade toward the lens and follow through past the contact point.
  const x=keys(t,[[0,708],[.67,746],[1.29,821],[1.47,831],[1.87,703],[2.59,731],[3.066,795],[3.38,849],[3.78,783],[4.01,764],[4.88,831],[5.48,813]])-41*hit
  const y=keys(t,[[0,238],[.68,246],[1.28,273],[1.505,267],[1.751,226],[2.5,239],[3.02,283],[3.38,269],[3.78,223],[4.82,268]])
  const angle=keys(t,[[0,.19],[1.23,.42],[1.51,.18],[1.79,-.04],[2.31,.26],[3.06,.52],[3.38,.32],[3.78,-.16],[4.82,.18]])
  const narrow=1-.34*pulse(t,1.54,.145)-.2*pulse(t,3.23,.25)-.14*pulse(t,3.92,.27)
  const sx=863+63*ease(701,831,x)+9*ease(2.91,3.38,t),sy=301+.084*(sx-878)
  const wx=x+57*narrow*Math.cos(angle),wy=y+53*Math.sin(angle)+11
  // Solve the two hinged carbon spars from the slider and racket socket.
  const dx=wx-sx,dy=wy-sy,d=Math.hypot(dx,dy)
  const across=(d*d+123**2-105**2)/(2*d)
  const height=Math.sqrt(Math.max(0,123**2-across**2))
  const ex=sx+(across*dx-height*dy)/d,ey=sy+(across*dy+height*dx)/d
  return {x,y,angle,narrow,sx,sy,wx,wy,ex,ey}
}
