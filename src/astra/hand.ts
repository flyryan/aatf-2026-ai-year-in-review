import {mix,ease} from '../overture/paint.ts'
import {hits} from './cues.ts'

export const rim={x:351,y:307}
const rest={x:462,y:485}
export const strike={x:rim.x+63,y:rim.y+17}
const lever=109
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
  const rise=1-knock
  const up=1-chink
  const restAngle=-.79-.055*(1-leaving)
  let angle=mix(restAngle+rise*.14,.534-up*.065,lift)
  // Clearing the rim, the paw draws a small arc toward the sleeve.
  const away=ease(4.44,4.67,t)*(1-ease(4.80,5.51,t))
  const hover=(1-leaving)*(1-knock)
  let x=mix(rest.x+hover*21,strike.x+up*16,lift)+turn*26+away*27
  let y=mix(rest.y-hover*32,strike.y+up*9,lift)-turn*9+away*7
  const fall=ease(4.91,5.64,t)
  x+=8*fall;y+=1.6*fall;angle+=.107*fall
  // He catches our eye over the rim, then starts the projector with
  // one final tap. The film catches this pose at the point of contact.
  const stop=hits.film[0]
  const liftOff=ease(stop-1.01,stop-.25,t)
  const cue=liftOff*(1-bounce(t,[stop]))
  x+=cue*10;y-=29*cue;angle+=.167*cue
  const wx=x+Math.cos(angle)*lever,wy=y+Math.sin(angle)*lever
  return {x,y,angle,wx,wy,lift}
}
