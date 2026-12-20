import {ease,mix,TAU} from '../../overture/paint.ts'
import {rand} from '../../stage/math.ts'
import {travel} from '../../september/camera.ts'
import {portrait} from '../../august/stage.ts'

export const count=32
export const facts=6
export const costs=[
  {time:50.36,label:'First search',amount:'$36.21+'},
  {time:52.27,label:'Reuse work',amount:'$1.24'},
  {time:54.04,label:'Switch models',amount:'$0.47'},
]

export function composition(w:number,h:number){
  const tall=portrait(w,h)
  const unit=Math.min(w/(tall?454:814),h/(tall?789:486))
  return {x:w*(tall?.5:.691),y:h*(tall?.631:.482),unit}
}

// Thirty-two stars become thirty-two books. The same parametric spiral
// carries a glint, the matching book and its wake, regardless of frame rate.
export function spiral(t:number,u:number){
  const a=TAU*(2.69*u+.157*(t-49.77))
  const r=137+19*Math.sin(u*6.2+1.2*t)
  const z=Math.cos(a)
  return {x:r*Math.sin(a),y:-174+212*u+29*z,depth:z,yaw:Math.sin(a)*.64}
}

export function volume(t:number,i:number){
  const u=i/(count-1)
  const v=spiral(t,u)
  const beat=48.79+.78*u
  const open=ease(beat,beat+.31,t)
  const flight=ease(beat-.41,beat+.79,t)
  const theta=i*2.39996+.59*(t-47)
  const radius=42+124*Math.sqrt(rand(i*57))
  const glintX=radius*Math.cos(theta),glintY=radius*Math.sin(theta)
  const lift=1-flight
  const leave=54.72+.33*rand(i)
  const far=1-ease(leave,55.91+.44*rand(i),t)
  const off=(1-far)*(259+43*rand(i*8))
  const x=mix(glintX,v.x,flight)+Math.sin(flight*Math.PI)*36*Math.cos(theta)
  const y=mix(glintY,v.y,flight)-Math.sin(flight*Math.PI)*61
  const width=(26+9*v.depth+3*rand(53*i))*(.87+.13*flight)
  const roll=(.17+.26*lift)*Math.sin(1.27*t+4*i)+.11*v.yaw
  const yaw=v.yaw+lift*(2.67+.98*rand(i*11))
  // Choose the exit side once, where the book leaves the spiral. A
  // rotating book can cross the centre while still travelling off stage.
  if(i!==count-1)return {x:x+(off&&spiral(leave,u).x>0?off:-off),y:y-74*(1-far),width:width*far,
    depth:v.depth,roll,yaw,open,visible:far}

  // Follow the final cover around to the front. Its spine becomes the
  // gutter of the physics notebook, the resting point for the next shot.
  const handoff=ease(54.83,55.85,t)
  const zoom=travel(t,[[54.83,0],[55.17,.25],[55.62,.903],[55.85,1]])
  return {x:mix(x,104,handoff),y:mix(y,0,handoff),width:mix(width,208,zoom),
    depth:v.depth+3*handoff,roll:roll*(1-handoff),yaw:yaw*(1-handoff),open,visible:1}
}
