import test from 'node:test'
import assert from 'node:assert/strict'
import {CUP, MILL, legal, neighbors, play, ports, signature, start} from '../../src/windmill/puzzle.ts'
import {hint} from '../../src/windmill/hint.ts'
import {replay, route, segment, sequence, stops, timeOf, total, transition} from '../../src/windmill/replay.ts'
import {center, crossing, marbleLens, plane, pitch} from '../../src/windmill/geometry.ts'
import {contactIndex, cues, samples, rate} from '../../src/windmill/sound.ts'
import {guided, guideAt, guideDuration, guideStops, nextMove, previousMove, tapPoint} from '../../src/windmill/guide.ts'

test('every tap has a clean lead-in and one move, with no change to the film clock', () => {
  assert.equal(total,17.75)
  assert.equal(guideDuration,39.35)
  assert.equal(guideAt(0).move,0)
  assert.equal(previousMove(0),0)
  assert.equal(nextMove(guideDuration),guideDuration)
  for (const [i,step] of guided.entries()) {
    const {cue,begin,end,before,after,move} = step
    const [x,y] = center(before.at)
    const target = move === 'turn' || before.at === CUP ? [x,y-13.02] : center(move)
    const lens = marbleLens(replay(timeOf(i)))
    assert.deepEqual([lens.x,lens.y],[x,y-13.02])
    assert.ok(Math.abs(lens.r - 15.159) < 1e-9)
    assert.deepEqual(tapPoint(step),target)
    assert.ok(begin-cue >= .87)
    assert.equal(previousMove(end),cue)
    assert.equal(nextMove(cue),end)
    assert.equal(previousMove(begin),cue)
    assert.equal(nextMove(begin),end)
    assert.equal(guideAt(end).move,i+1)
    assert.equal(guideAt(end).phase,1)
    const contact = cue + .8 * (begin-cue)
    for (const low of [false,true]) {
      const pending = guideAt(contact,low)
      assert.ok(Math.abs(pending.phase-.8) < 1e-8)
      assert.deepEqual(pending.frame,replay(timeOf(i),low))
      assert.deepEqual(guideAt(begin+.04,low).frame.state,before)
      assert.deepEqual(guideAt(end,low).frame,replay(timeOf(i+1),low))
      assert.deepEqual(guideAt(end,low).frame.state,after)
      assert.deepEqual(guideAt(contact,low),pending)
    }
  }
  for (const [i,stop] of guideStops.entries()) {
    assert.equal(stop.name,stops[i].name)
    assert.deepEqual(guideAt(stop.time).frame,replay(stops[i].time))
  }
})

test('release, opposing gear motion and joined rails follow the physical layout', () => {
  assert.deepEqual(legal(start),[6])
  assert.throws(() => play(start,'turn'))
  const first = play(start,6)
  assert.deepEqual(first.wheels,start.wheels)
  assert.deepEqual(legal(first),['turn'])
  assert.throws(() => play(first,7))
  assert.throws(() => play(first,0))
  assert.deepEqual(play(first,'turn').wheels,[3,3,3, 3,2,0, 0,2,3])
  const vectors = [[-plane[2],-plane[3]],[plane[0],plane[1]],[plane[2],plane[3]],[-plane[0],-plane[1]]]
  for (const [i,row] of neighbors.entries()) {
    for (const [dir,j] of row.entries()) {
      if (j < 0) continue
      for (const axis of [0,1]) {
        const d = vectors[dir][axis]*pitch/2
        assert.ok(Math.abs(center(i)[axis]+d-(center(j)[axis]-d)) < 1e-8)
      }
    }
  }
  assert.deepEqual(crossing(0),center(2))
  assert.deepEqual(crossing(1),center(MILL))
})

test('both bells and a bridge-facing track are necessary in every orientation', () => {
  for (let bells=0; bells<=3; bells++) {
    for (let rotation=0; rotation<=3; rotation++) {
      const wheels = [...start.wheels]
      wheels[2] = rotation
      const state = {at:2,wheels,bells}
      assert.equal(legal(state).includes(MILL),bells === 3 && (rotation === 0 || rotation === 1))
    }
  }
  assert.deepEqual(legal(sequence.at(-1).after),[])
  assert.throws(() => play(sequence.at(-1).after,'turn'))
})

test('the same route, including rewinds, is legal across every sampled cut', () => {
  let s = start
  assert.deepEqual(stops.map(x => x.moves),[0,1,5,8,11,14,17,23,24])
  for (const [i,step] of sequence.entries()) {
    const {before,after,move,begin,duration} = step
    assert.deepEqual(s,before)
    if (before.at !== CUP && move !== MILL && move !== 'turn') {
      const dir = neighbors[s.at].indexOf(move)
      assert.ok(ports(s.at,s.wheels[s.at]).includes(dir))
      assert.ok(ports(move,s.wheels[move]).includes((dir+2)%4))
    }
    if (move === 'turn') {
      const spun = Array.from({length:4}).reduce(state => play(state,'turn'),s)
      assert.deepEqual(spun,s)
    }
    s = play(s,move)
    assert.deepEqual(after,s)
    for (const low of [false,true]) {
      assert.deepEqual(replay(begin+duration-.001,low).state,before)
      assert.deepEqual(replay(begin+duration+.001,low).state,after)
      assert.deepEqual(replay(timeOf(i+1),low).state,s)
    }
  }
  assert.equal(s.at,MILL)
  for (const [i,stop] of stops.entries()) {
    const checkpoint = replay(stop.time)
    assert.equal(checkpoint.state.bells,i < 4 ? 0 : i < 6 ? 1 : 3)
    assert.equal(checkpoint.finish > 0,i === stops.length-1)
    if (i === 0) continue
    const prev = stops[i-1]
    assert.deepEqual(segment(prev.moves,stop.moves,0),replay(prev.time))
    assert.deepEqual(segment(prev.moves,stop.moves,1),checkpoint)
    assert.deepEqual(replay(total),segment(23,24,1))
    assert.deepEqual(replay(stop.time),checkpoint)
  }
  assert.deepEqual(replay(-10),replay(0))
  assert.deepEqual(replay(100),replay(total))
})

test('a hint solves the current board, including a wrong turn and the opposite bell order', () => {
  for (const step of sequence) assert.equal(hint(step.before),step.move)
  for (const prefix of [[6,'turn',7,'turn',4,'turn',1],[6,'turn',7,'turn',4,'turn','turn','turn',7,8]]) {
    let s = prefix.reduce(play,start)
    assert.equal(s.bells,prefix.at(-1) === 8 ? 2 : 0)
    for (let n=0; n<60 && s.at !== MILL; n++) s = play(s,hint(s))
    assert.equal(s.at,MILL)
    assert.equal(hint(s),undefined)
  }
})

test('the guided and free boards share all 24 film contacts and ring a bell only once', () => {
  const order = Array.from({length:24},(_,i)=>i)
  assert.deepEqual(sequence.map(contactIndex),order)
  assert.deepEqual(guided.map(contactIndex),order)
  // Go for the lower bell first, backtrack and enter that socket again.
  let state = [6,'turn',7,'turn',4,'turn','turn','turn',7].reduce(play,start)
  const first = transition(state,8)
  assert.equal(contactIndex(first),16)
  const back = transition(first.after,7)
  const second = transition(back.after,8)
  for(const step of [back,second]) {
    const choice=sequence[contactIndex(step)]
    assert.equal(choice.before.bells,choice.after.bells)
    assert.notEqual(choice.move,'turn')
    assert.notEqual(choice.move,MILL)
    assert.notEqual(choice.before.at,CUP)
  }
  state = second.after
  let upper = 0
  for(let i=0; i<60 && state.at!==MILL; i++) {
    const step=transition(state,hint(state)), index=contactIndex(step)
    if (step.move==='turn') assert.equal(sequence[index].move,'turn')
    if (step.move===MILL) assert.equal(index,23)
    if (step.before.bells!==step.after.bells) {
      assert.equal(index,10)
      upper++
    }
    state=step.after
  }
  assert.equal(upper,1)
  assert.equal(state.at,MILL)
})

test('the two strikes, teeth and five-note payoff coincide with the animation', () => {
  const bells = []
  for (const step of sequence) {
    const notes = cues(step)
    if (step.after.bells !== step.before.bells) {
      const bell = notes.find(n => n.duration === .85)
      bells.push(bell.pitch)
      assert.equal(bell.at,step.duration)
    }
    if (step.move === 'turn') {
      assert.equal(notes.length,8)
      notes.slice(0,-1).forEach(({at},i) => {
        const progress = replay(step.begin + at).progress
        assert.ok(Math.abs(progress-(i+1)/8)<1e-7)
      })
    }
    for (const immediate of [false,true]) {
      const audio = samples(step,immediate)
      const peak = audio.reduce((p,x) => Math.max(p,Math.abs(x)),0)
      assert.ok(peak > .001 && peak < .11)
      if (!immediate) assert.ok(Math.abs(audio.length/rate - (step.duration+step.settle)) <= 1/rate)
    }
  }
  assert.deepEqual(bells,[587.33,880])
  const final = sequence.at(-1)
  assert.deepEqual(cues(final).slice(1).map(n => n.pitch),[293.66,329.63,369.99,440,587.33])
  assert.equal(cues(final).at(-1).at,final.duration)
})

// An independent breadth-first traversal, separate from both the A* hint
// and the hand-authored replay. Only distinguish 0, 1, or several paths.
test('all reachable positions, both orders, and the unique shortest solution', () => {
  const space = 4**9*64
  const depth = new Uint8Array(space), ways = new Uint8Array(space)
  const queue = new Uint32Array(space)
  queue[0] = signature(start)
  depth[queue[0]] = ways[queue[0]] = 1
  let head=0, tail=1, shortest=Infinity, wins=0, count=0, earliest=[0,0,0,0]
  while (head<tail) {
    const key = queue[head++]
    let orientation = key >>> 6
    const at = (key >> 2) & 15, bells = key & 3, moves = depth[key]-1
    if (at === MILL) {
      if (!wins) shortest = moves
      if (moves === shortest) count += ways[key]
      wins++
      continue
    }
    if (bells && !earliest[bells]) earliest[bells] = moves
    const wheels = new Array(9)
    for (let j=8; j>=0; j--) {wheels[j] = orientation & 3; orientation >>>= 2}
    const state = {at,wheels,bells}
    for (const move of legal(state)) {
      const next = signature(play(state,move))
      if (!depth[next]) {
        depth[next] = moves+2
        queue[tail++] = next
      }
      if (depth[next] === moves+2) ways[next] = Math.min(2,ways[next]+ways[key])
    }
  }
  assert.equal(tail-wins-1,3430088)
  assert.equal(wins,122876)
  assert.deepEqual(earliest,[0,11,10,17])
  assert.equal(shortest,24)
  assert.equal(shortest,route.length)
  assert.equal(count,1)
})
