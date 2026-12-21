import type {Point} from '../overture/paint.ts'
import {mix} from '../stage/math.ts'
import {CUP, MILL, drive} from './puzzle.ts'
import type {Frame} from './replay.ts'
import model from '../../art/windmill/sections.json' with {type:'json'}

export const tower = {x:874, y:212, k:.95}
export const {pitch, rise, sections, gate} = model
export const channels = {arm:model.arm,launch:model.launch,bridge:model.bridge}
const {right, down, origin, mill, cup} = model
// The orthographic camera is common to the teeth, rails, cup and indicators.
// Its two rows are perpendicular, with equal length including the Z column.
export const plane = [right[0]/pitch, right[1]/pitch, down[0]/pitch, down[1]/pitch] as const
export const scale = Math.hypot(plane[0],plane[2])
export const tilt = Math.hypot(plane[1],plane[3])/scale
export function project(x:number, y:number, z=0):Point {
  return [origin[0]+plane[0]*x+plane[2]*y, origin[1]+plane[1]*x+plane[3]*y-rise*z]
}
export function center(i:number):Point {
  if (i===CUP) return project(cup[0],cup[1])
  if (i===MILL) return project(mill[0],mill[1])
  return project((i%3-1)*pitch,(Math.floor(i/3)-1)*pitch)
}
export const bells = model.bells.map(([x,y])=>project(x,y))
export function barrier(offset=0):Point {
  const [x,y]=gate.point
  return project(pitch+x-offset*Math.sin(gate.angle),y-pitch+offset*Math.cos(gate.angle))
}

// The first half pitch is a rigid arm. The fixed span starts exactly at its
// tangent. The same quadratic supplies both lips of the exported bridge.
export function crossing(t:number):Point {
  const seam=1.5*pitch
  const x=mix(pitch,mill[0],t), u=Math.max(0,(x-seam)/(mill[0]-seam))
  return project(x,mix(-pitch,mill[1],u*u))
}
export function wheelPose(frame:Frame, i:number) {
  const {state,next,move,progress}=frame
  const spin = move==='turn' ? drive(state.at,i)*progress : 0
  const angle = (state.wheels[i]+spin)*Math.PI/2
  // Only the loaded ring slides on its spindle into the opposite bank.
  // This engages its immediate neighbors without driving the rest.
  const active = i===state.at ? (i===next.at ? 1 : Math.max(0,1-progress*4)) :
    i===next.at ? Math.max(0,progress*4-3) : 0
  const height = (i%2 ? 1-active : active)*model.lift
  return {angle,height,teeth:angle+(i%2)*Math.PI/model.teeth}
}

export function marblePosition(frame:Frame):Point {
  const {state,next,progress,move}=frame
  if (move===MILL) return crossing(progress)
  const [x,y]=center(state.at), [endX,endY]=center(next.at)
  return [mix(x,endX,progress),mix(y,endY,progress)]
}

export const marbleScale=.93, marbleRadius=16.3
export function marbleLens(frame:Frame) {
  const [x,y]=marblePosition(frame)
  return {x,y:y-rise*model.ballZ,r:marbleRadius*marbleScale}
}
