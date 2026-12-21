import {ease,mix,TAU,windowed} from '../../overture/paint.ts'
import {rand} from '../../stage/math.ts'
import {travel} from '../../september/camera.ts'
import {portrait} from '../../august/stage.ts'

export const count=32
export const facts=6
// One impact per column, right to left. All four shelves line up with it.
export const landings=[52.9,53.2,53.46,53.67,53.86,54.01,54.14,54.25]
export const costs=[
  {time:54.6,label:'Original run',amount:'$36.21+'},
  {time:56.95,label:'Reused pages',amount:'$1.24'},
  {time:59.27,label:'New model',amount:'47¢'},
]

export function composition(w:number,h:number){
  const tall=portrait(w,h)
  const unit=Math.min(w/(tall?454:814),h/(tall?789:486))
  return {x:w*(tall?.5:.691),y:h*(tall?.631:.482),unit}
}

export const shelfX=(column:number)=>43*(column-3.5)
export const shelfY=(row:number)=>-169+53*row

// The last star in the observatory becomes the book that opens on the
// desk. Each glint and cover share the same route through the spiral.
export function spiral(t:number,u:number){
  const a=TAU*(2.69*u+.143*(t-53.77))
  const r=137+19*Math.sin(u*6.2+1.2*t)
  const z=Math.cos(a)
  return {x:r*Math.sin(a),y:-174+212*u+29*z,depth:z,yaw:Math.sin(a)*.64}
}

export function volume(t:number,i:number){
  const col=i%8,row=Math.floor(i/8)
  const v=spiral(t,i/(count-1))
  const beat=landings[7-col]
  const open=ease(beat-.69,beat-.24,t)
  const flight=ease(beat-1.16,beat,t)
  const theta=i*2.39996+.59*(t-51)
  const radius=42+124*Math.sqrt(rand(i*57))
  const gather=ease(51.43,52.69,t)
  const glintX=mix(radius*Math.cos(theta),v.x,gather)
  const glintY=mix(radius*Math.sin(theta),v.y,gather)
  const x=mix(glintX,shelfX(col),flight)
  const y=mix(glintY,shelfY(row),flight)-100*flight*(1-flight)
  const width=mix(24+9*v.depth,27.5,flight)
  const depth=v.depth*(1-flight)
  const roll=(1-flight)*.35*Math.sin(1.27*t+4*i)
  const yaw=(1-flight)*(v.yaw+2.77)
  const read=costs[0].time+.11+i*.056
  const revisit=costs[1].time+.06+(count-1-i)*.054
  const slip=windowed(t,read,read+.26,60.5,60.85)
  const reuse=windowed(t,revisit,revisit+.15,revisit+.26,revisit+.5)
  if(i!==count-1){
    // Return to the stacks behind the desk. Peel the rows off in order
    // so the back covers never cross over the last book.
    const out=ease(60.72+.084*row,61.54+.084*row,t)
    return {x:x+out*65*Math.sign(shelfX(col)),y:y-out*(91+41*rand(i*8)),width:width*(1-out),
      depth,roll,yaw:yaw+out*1.56,open,visible:1-out,slip,reuse}
  }

  // Its spine becomes the gutter of the physics notebook.
  const handoff=ease(60.72,61.85,t)
  const lift=4*handoff*(1-handoff)
  const zoom=travel(t,[[60.72,0],[61.15,.25],[61.62,.903],[61.85,1]])
  return {x:mix(x,104,handoff),y:mix(y,0,handoff)-23*lift,width:mix(width,208,zoom),
    depth:depth+3*handoff,roll:roll-.094*lift,yaw,open,visible:1,slip,reuse}
}
