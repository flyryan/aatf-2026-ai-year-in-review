import {CUP, MILL, play, start, type Move, type State} from './puzzle.ts'
import {smooth, sat, mix} from '../../src/stage/math.ts'

// Entries are destinations or quarter turns. Every frame is a consequence
// of a legal player action, including the first release and the final roll.
const turn = 'turn'
export const route: readonly Move[] = [
  6, turn, 7, turn, 4, turn, turn, 1, turn, turn, 0,
  turn, 3, 4, turn, 7, 8, 7, 4, turn, turn, 5, 2, MILL
]
export type Step = {
  before: State, after: State, move: Move, duration: number, settle: number
}
export function transition(before: State, move: Move): Step {
  const after = play(before, move)
  const duration = move === MILL ? 1.18 : before.at === CUP ? .69 : move === turn ? .41 : .46
  const settle = move === MILL ? 2.4 : before.bells !== after.bells ? .88 : .10
  return {before, after, move, duration, settle}
}

export type Frame = {
  state: State, next: State, move?: Move, progress: number, time: number,
  // Seconds since striking a bell or arriving at the windmill.
  arrival: number, finish: number
}
export function still(state: State, time = 0): Frame {
  return {state, next: state, time, progress: 0, arrival: Infinity, finish: state.at === MILL ? 2.4 : 0}
}

export function sample(step: Step, elapsed: number, time = elapsed, reduced = false): Frame {
  const {before, after, move, duration} = step
  if (reduced) return still(elapsed >= duration ? after : before)
  if (elapsed < duration) {
    const u = sat(elapsed / duration)
    const progress = move === turn ? (1 - Math.cos(Math.PI * u)) / 2 : smooth(0, 1, u)
    return {state: before, next: after, move, time, progress, arrival: Infinity, finish: 0}
  }
  const age = elapsed - duration
  return {...still(after, time), arrival: after.bells === before.bells ? Infinity : age,
    finish: after.at === MILL ? age : 0}
}

let cursor = 0, state = start
export const sequence = route.map(move => {
  const step = transition(state, move), begin = cursor
  cursor += step.duration + step.settle
  state = step.after
  return {...step, begin, end: cursor}
})
export const total = cursor
export const timeOf = (moves: number) => sequence[moves - 1]?.end ?? 0
export const stops = [
  [0, 'Start'], [1, 'Launch'], [5, 'Junction'], [8, 'Upper track'],
  [11, 'First bell'], [14, 'Return'], [17, 'Second bell'], [23, 'Bridge'], [24, 'Windmill']
].map(([moves, name]) => ({moves: Number(moves), name: String(name), time: timeOf(Number(moves))}))

export function replay(seconds: number, reduced = false): Frame {
  const t = Math.min(total, Math.max(0, seconds))
  const step = sequence.find(s => t <= s.end)!
  return sample(step, t - step.begin, t, reduced)
}

// A chapter can use any contiguous section, with a short hold before and
// after it. Access is random. Visiting a scene twice never changes the play.
export function segment(from: number, to: number, unit: number, reduced = false) {
  const t = unit <= .1 ? timeOf(from) : unit >= .9 ? timeOf(to) :
    mix(timeOf(from), timeOf(to), (unit - .1) / .8)
  return replay(t, reduced)
}
