import test from 'node:test'
import assert from 'node:assert/strict'
import {runs,result,instruments} from '../src/october/comparison.ts'

test('the single Pandoc agent passes September’s 1024 at the chime',()=>{
  assert.deepEqual(runs.map(s=>s.count),[1024,1,32])
  assert.deepEqual(runs.map((_,i)=>result(i,162)),[55.1,56.2,79.6])
  assert.ok(result(1,158.19)<result(0,158.19))
  assert.ok(result(1,158.21)>result(0,158.21))
  assert.equal(result(2,159.99),0)
})
test('the two science scores appear four weeks apart, on their own musical cues',()=>{
  assert.deepEqual(instruments.map(s=>[s.name,s.day,s.score,s.stop]),[
    ['Argon','Sep 30',52.9,190.4],['Carbon','Oct 28',64.8,192.8]
  ])
})
