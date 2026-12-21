import {type C, type Point, ease, oval, paint, pulse} from '../overture/paint.ts'
import {type Frame as Camera, lens} from '../march/camera.ts'
import {center, marbleLens, plane, rise, sections} from './geometry.ts'
import {CUP, MILL, names} from './puzzle.ts'
import {replay, sequence, still, stops, type Step} from './replay.ts'

// Same hit points as the game. Release and turn on the glass itself.
// Roll by choosing the socket at the other end of a connected track.
export function tapPoint(step: Step): Point {
  if (step.before.at !== CUP && step.move !== 'turn') return center(step.move)
  const {x,y} = marbleLens(still(step.before))
  return [x,y]
}

// Draw after the board on the same canvas. The caller owns the duration.
// 0 and 1 are clean cuts. The March cursor presses down at phase 0.8.
export function tapHighlight(c: C, camera: Camera, step: Step, phase: number, reduced = false) {
  if (phase <= 0 || phase >= 1) return
  const t = reduced ? .68 : phase
  const approach = 1 - ease(.08,.54,t), press = pulse(t,.8,.078)
  const radius = 24 + 8*approach - 3*press + 12*ease(.84,1,t)
  const scale = .69 - .105*press
  c.save()
  lens(c,camera)
  c.translate(...tapPoint(step))
  c.globalAlpha *= ease(0,.12,t) * (1 - ease(.88,1,t))
  c.save()
  if(step.before.at!==CUP&&step.move!=='turn')c.transform(...plane,0,-rise*sections.hub.top)
  oval(c,0,0,radius,radius,'transparent',0,5.95,'#112f36')
  oval(c,0,0,radius,radius,'transparent',0,3.26,press > .5 ? '#fff7cc' : '#a2ffed')
  c.restore()
  c.translate(18*approach + 3*(1-press),19*approach + 3*(1-press))
  c.scale(scale,scale)
  paint(c,'M0 0V48L12 37L21 56L31 51L21 32H37Z','#14222e',3.8,'#fffbe5')
  c.restore()
}

// Only the standalone demonstration uses this extended clock. Each step
// gets a quiet interval before its original roll, turn and sound begin.
const ms = (seconds: number) => Math.round(seconds * 1000) / 1000
let lead = 0
export const guided = sequence.map(step => {
  const cue = ms(step.begin + lead)
  lead += step.before.at === CUP || step.move === MILL ? 1.12 : .88
  return {...step, cue, begin: ms(step.begin + lead), end: ms(step.end + lead)}
})
export const guideDuration = guided.at(-1)!.end
export const guideStops = stops.map(s => ({...s,time:guided[s.moves-1]?.end ?? 0}))
export const previousMove = (t: number) => guided.findLast(s => s.end < t)?.end ?? 0
export const nextMove = (t: number) => guided.find(s => s.end > t)?.end ?? guideDuration

function describe({before,move}: Step) {
  if (before.at === CUP) return 'Release the marble.'
  if (move === MILL) return 'Roll across the bridge to the windmill.'
  if (move !== 'turn') return 'Roll to the ' + names[move] + '.'
  return 'Turn the wheel under the marble.'
}

export function guideAt(seconds: number, reduced = false) {
  const t = Math.min(guideDuration,Math.max(0,seconds))
  const i = guided.findIndex(s => t <= s.end)
  const step = guided[i], original = sequence[i]
  const phase = Math.min(1,(t-step.cue)/(step.begin-step.cue))
  // Use exact film times at both ends. There is no accumulated frame
  // count and no dependency on how often playback paused or sought.
  const time = t <= step.begin ? original.begin : t >= step.end ? original.end :
    original.begin + (t-step.begin)
  const move = t === 0 ? 0 : i+1
  const label = move ? 'Move ' + move + '. ' + describe(step) : 'Start in the cup.'
  return {step,phase,move,label,frame:replay(time,reduced)}
}
