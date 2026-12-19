import type {Point} from '../../src/overture/paint.ts'
import {CUP, MILL} from './puzzle.ts'

export const tower = {x: 874, y: 212, k: .95}
export const pitch = 90
// The horizontal and vertical axes follow the two sloping sides of the tray.
export const plane = [89 / pitch, 20 / pitch, -42 / pitch, 67 / pitch] as const
export function center(i: number): Point {
  if (i === CUP) return [457, 315 - 71 * 20 / 89]
  if (i === MILL) return [862, 258]
  const col = i % 3, row = Math.floor(i / 3)
  return [612 + 89 * col - 42 * row, 181 + 20 * col + 67 * row]
}
export const bells: Point[] = [[555, 162], [773, 377]]
const [x, y] = center(2)
export const bridge: Point[] = [[x, y], [x + 44.5, y + 10], [x + 67, y + 15.06], [862, 258]]
export function crossing(t: number): Point {
  const u = 1 - t
  const k = (i: number) => bridge[0][i]*u**3 + 3*bridge[1][i]*t*u*u + 3*bridge[2][i]*t*t*u + bridge[3][i]*t**3
  return [k(0), k(1)]
}
