import test from 'node:test'
import assert from 'node:assert/strict'
import {minutesAt} from '../src/october/people/care.ts'

test('Clinic clocks share a time scale and stop at each median',()=>{
  assert.equal(minutesAt(116,25),0)
  assert.equal(minutesAt(116.9,33),0)
  for(let t=116.9;t<118.9;t+=.02)assert.equal(minutesAt(t,25),minutesAt(t,33))
  assert.equal(minutesAt(119.05,25),25)
  assert.ok(minutesAt(119.05,33)>25)
  for(const end of [25,33]){
    assert.ok(Math.abs(minutesAt(119.6,end)-end)<1e-8)
    assert.equal(minutesAt(120.45,end),end)
  }
})
