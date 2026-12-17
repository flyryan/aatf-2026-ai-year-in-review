import {type C,type Point,mix,oval,stops,paint} from '../overture/paint.ts'
import {catchPose,enter,exit} from './grip.ts'
import {glove} from './glove.ts'
import {catchTime,lastDrive} from './ball.ts'
import {sat} from '../stage/math.ts'

export function ping(c:C,x:number,y:number,r:number,impact=0,angle=0){
  c.save();c.translate(x,y);c.rotate(angle)
  c.scale(r*(1+.095*impact),r*(1-.142*impact))
  const celluloid=stops(c.createRadialGradient(.23,-.43,.09,.08,-.2,1.19),
    ['#fffff4','#fff9e7','#efe4ce','#c7b699','#998575'])
  oval(c,0,0,1,1,celluloid,0,.064,'#3c3035')
  paint(c,'M-.931 .02Q-.85 -.77 -.18 -.93Q-.72 -.75 -.931 .02Z','#fffdf9')
  oval(c,.36,-.55,.195,.109,'#fffefb9c',.61)
  c.restore()
}

// One ball stays locked in the paw through the turn and the cut.
export function paw(c:C,w:number,h:number,t:number){
  if(t<enter||t>exit)return
  const pose=catchPose(w,h,t)
  if(t>=catchTime)ping(c,pose.x,pose.y,pose.r)
  glove(c,w,h,pose,t)
}

export function incoming(w:number,h:number,t:number,from:Point,r:number){
  const to=catchPose(w,h,Math.max(t,catchTime))
  const u=sat((t-lastDrive)/(catchTime-lastDrive))
  // Perspective magnifies the ball as it approaches the lens.
  const k=u/(1+2.49*(1-u))
  const across=u*(1+.19*(1-u))
  return {x:mix(from[0],to.x,across),y:mix(from[1],to.y,k)-.648*to.r*4*u*(1-u),r:mix(r,to.r,k)}
}
