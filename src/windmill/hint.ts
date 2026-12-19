import {CUP, MILL, legal, play, signature, type State, type Move} from './puzzle.ts'

const distance = (a: number, b: number) =>
  Math.abs(a % 3 - b % 3) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3))

// Even with all tracks aligned, the marble still has to visit every
// unstruck bell, reach the mill wheel, and roll over the bridge.
function remaining({at, bells}: State) {
  if (at === MILL) return 0
  if (at === CUP) return 10
  if (!bells) return Math.min(distance(at, 0), distance(at, 8)) + 4 + 2 + 1
  if (bells === 3) return distance(at, 2) + 1
  return distance(at, bells === 1 ? 8 : 0) + 2 + 1
}

type Candidate = {state: State, steps: number, first?: Move}
// A* with integer priorities. Return only a single suggestion for the
// player's actual position, even if they've left the filmed route.
export function hint(state: State): Move | undefined {
  const buckets: Candidate[][] = []
  const best = new Map<number, number>()
  function visit(node: Candidate) {
    const key = signature(node.state)
    if ((best.get(key) ?? Infinity) <= node.steps) return
    best.set(key, node.steps)
    const estimate = node.steps + remaining(node.state)
    ;(buckets[estimate] ??= []).push(node)
  }
  visit({state, steps: 0})
  for (let i = 0; i < buckets.length; i++) {
    while (buckets[i]?.length) {
      const node = buckets[i].pop()!
      if (node.state.at === MILL) return node.first
      if (best.get(signature(node.state)) !== node.steps) continue
      for (const move of legal(node.state)) {
        visit({state: play(node.state, move), steps: node.steps + 1, first: node.first ?? move})
      }
    }
  }
}
