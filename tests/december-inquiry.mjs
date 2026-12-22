import assert from 'node:assert/strict'
import test from 'node:test'
import {amber,arrival,square} from '../src/december/inquiry.ts'
test('the research cards settle before the camera tracks onto the next page',()=>{
  const times=Array.from({length:5},(_,i)=>arrival(i))
  assert.equal(new Set(times).size,5)
  assert.ok(Math.max(...times)+.8<3.41)
})
test('the unsure tally covers 43 percent of a complete grid',()=>{
  const slots=Array.from({length:100},(_,i)=>square(i))
  assert.equal(amber,43)
  assert.equal(slots.filter(s=>s.gold).length,43)
  assert.equal(new Set(slots.map(s=>s.row+','+s.col)).size,100)
  assert.ok(Math.max(...slots.map(s=>s.u))+.24<3)
})
