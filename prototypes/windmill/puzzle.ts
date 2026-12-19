// Nine wheels, numbered in reading order on the surface of the box.
//  Bell  0 1 2   →  mill
//        3 4 5
//  Cup → 6 7 8   Bell
// The ball's weight engages the teeth of the occupied plate. Only its
// immediate neighbors are driven. Empty plates don't transmit further.
export const CUP = 9, MILL = 10
export const names = [
  'upper left bell', 'upper center', 'upper right', 'middle left', 'center',
  'middle right', 'lower left', 'lower center', 'lower right bell', 'starting cup', 'windmill'
]
export const neighbors = names.slice(0, 9).map((_, i) => [
  i >= 3 ? i - 3 : -1, i % 3 < 2 ? i + 1 : -1,
  i <= 5 ? i + 3 : -1, i % 3 ? i - 1 : -1
])
export type State = {readonly at: number, readonly wheels: readonly number[], readonly bells: number}
export type Move = number | 'turn'
export const start: State = {at: CUP, wheels: [3,3,3, 0,2,0, 3,3,3], bells: 0}
export const bellAt = (i: number) => i === 0 ? 1 : i === 8 ? 2 : 0
export const drive = (at: number, i: number) => i === at ? 1 : neighbors[at]?.includes(i) ? -1 : 0

// A quarter turn opens the next pair of ports (three on the junction).
// 0 = up, 1 = right, 2 = down, 3 = left, in the board's own plane.
export function ports(i: number, orientation: number): number[] {
  return i === 4 ? [orientation, (orientation+1)%4, (orientation+2)%4] :
    [orientation, (orientation+1)%4]
}
function open(s: State, i: number, side: number) {
  return ((4 + side - s.wheels[i]) % 4) <= (i === 4 ? 2 : 1)
}
export function legal(s: State): Move[] {
  const i = s.at
  if (i === CUP) return [6]
  if (i === MILL) return []
  const options: Move[] = []
  if (i === 2 && s.bells === 3 && open(s, 2, 1)) options.push(MILL)
  neighbors[i].forEach((j, d) => {
    if (j >= 0 && open(s, i, d) && open(s, j, (d + 2) % 4)) options.push(j)
  })
  options.push('turn')
  return options
}

export function play(s: State, move: Move): State {
  if (!legal(s).includes(move)) throw new Error('Blocked move from ' + names[s.at] + ' to ' + move)
  if (move === 'turn') {
    const wheels = s.wheels.map((turn, i) => (turn + 4 + drive(s.at, i)) % 4)
    return {...s, wheels}
  }
  return {...s, at: move, bells: s.bells | bellAt(move)}
}
export const signature = (s: State) =>
  s.wheels.reduce((o, n) => o * 4 + n, 0) * 64 + s.at * 4 + s.bells
