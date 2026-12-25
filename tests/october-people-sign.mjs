import test from 'node:test'
import assert from 'node:assert/strict'
import {corners,folded,signAt} from '../src/october/people/sign.ts'
import {deck,hole} from '../src/october/people/board.ts'

const at=t=>corners(signAt(t))
test('The sign waits folded behind the board, above the floor, and swings up on one hinge',()=>{
  assert.equal(signAt(95.14),folded)
  assert.equal(signAt(95.65),folded)
  // Folded back, it lies behind the far edge and never sinks into the floor.
  for(const {y,z} of at(95.6)){assert.ok(y<0);assert.ok(z>=0)}
  let last=folded
  for(let t=95.65;t<=95.98;t+=1/120){
    const angle=signAt(t)
    assert.ok(angle<=last);last=angle
    for(const {z} of at(t))assert.ok(z>=-.01,`${t}: ${z}`)
  }
  assert.ok(Math.abs(signAt(95.98))<1e-9)
  // A short tremble against the stop, then still.
  for(let t=95.98;t<98;t+=1/60)assert.ok(Math.abs(signAt(t))<.036)
  assert.ok(Math.abs(signAt(96.8))<.001)
})

test('The panel is rigid: its sides keep their length in every position',()=>{
  // The board counts x along its slope, 8.5 inches up in 48. Across the floor it is a little less.
  const level=Math.sqrt(1-(8.5/48)**2)
  const sides=c=>c.map((p,i)=>{const q=c[(i+1)%4];return Math.hypot((p.x-q.x)*level,p.y-q.y,p.z-q.z)})
  const still=sides(at(97))
  for(let t=95.6;t<96.2;t+=1/60)sides(at(t)).forEach((v,i)=>assert.ok(Math.abs(v-still[i])<1e-9))
})

test('The standing sign leaves the hole free while the bag falls through',()=>{
  for(let t=95.5;t<97;t+=1/60){
    const points=at(t).map(p=>deck(p.x,p.y,p.z))
    // While it is up over the deck its lower edge stays behind the hole.
    if(t>95.8)assert.ok(Math.max(...points.map(p=>p[1]))<hole[1]-8,`${t}`)
  }
})
