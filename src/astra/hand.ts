import {mix,ease} from '../overture/paint.ts'
import {hits} from './cues.ts'

export const rim={x:351,y:307}
const rest={x:462,y:485}
export const strike={x:rim.x+63,y:rim.y+17}
const lever=109
const down=-.845,up=.534
// Position from the actual contact point, then solve for the grip. The
// shoulder follows much less than the wrist and the tip rebounds first.
function bounce(t:number,line:number[]){
  let k=0
  for(const time of line){
    const dt=t-time
    const air=dt<0?.126:.17
    if(Math.abs(dt)<air)k=Math.max(k,(1-Math.abs(dt)/air)**2)
  }
  return k
}
export function baton(t:number){
  const lift=ease(1.55,2.25,t)*(1-ease(4.64,5.62,t))
  const knock=bounce(t,hits.desk),chink=bounce(t,hits.glass)
  const leaving=ease(4.4,4.65,t)
  const turn=Math.sin(lift*Math.PI)
  const hover=(1-leaving)*(1-knock)
  const glassAir=1-chink
  const restAngle=down+.055*leaving
  let angle=mix(restAngle+hover*.227,up-glassAir*.065,lift)
  // Swing the point around the grip. Pulling the shaft towards the
  // shoulder here used to hide the knuckles in the scarf on both lifts.
  const away=ease(4.44,4.67,t)*(1-ease(4.80,5.51,t))
  let x=mix(rest.x-hover*20,strike.x+glassAir*16,lift)+turn*3+away*9
  let y=mix(rest.y-hover*28,strike.y+glassAir*9,lift)+turn*8+away*7
  const fall=ease(4.91,5.64,t)
  y+=1.6*fall;angle-=.024*fall
  // He catches our eye over the rim, then starts the projector with
  // one final tap. The film catches this pose at the point of contact.
  const stop=hits.film[0]
  const liftOff=ease(stop-1.01,stop-.25,t)
  const cue=liftOff*(1-bounce(t,[stop]))
  x-=cue*18;y-=28*cue;angle+=.19*cue
  const wx=x+Math.cos(angle)*lever,wy=y+Math.sin(angle)*lever
  return {x,y,angle,wx,wy,lift}
}

// The index and thumb hold the same point on the lacquer. The palm rolls
// around it, while the other end of the forearm stays planted on the desk.
// Work in the pencil's frame so the contacts cannot slip as it turns.
export const pinch=64,penLength=169
export function grip(pen:ReturnType<typeof baton>){
  const {x,y,angle}=pen
  const roll=(angle-down)/(up-down)
  const reach=67+9*roll,bend=.73-.56*roll
  const wristX=pinch+reach*Math.cos(bend),wristY=reach*Math.sin(bend)
  const ex=610,ey=434
  const co=Math.cos(angle),si=Math.sin(angle)
  const ux=(ex-x)*co+(ey-y)*si-wristX
  const uy=(ey-y)*co-(ex-x)*si-wristY
  const length=Math.hypot(ux,uy)
  return {roll,wristX,wristY,ex,ey,length,dir:Math.atan2(uy,ux)}
}
