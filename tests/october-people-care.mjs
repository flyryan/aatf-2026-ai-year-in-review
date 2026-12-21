import test from 'node:test'
import assert from 'node:assert/strict'
import {visitAt} from '../src/october/people/care.ts'

test('The Dresden clocks run together until the summary group reaches its 25-minute median',()=>{
  const initial={usual:0,summary:0,card:0}
  assert.deepEqual(visitAt(114),initial)
  assert.deepEqual(visitAt(118.2),initial)
  for(let f=1;f<=120;f++){
    const {usual,summary,card}=visitAt(118.2+f/60)
    assert.ok(Math.abs(usual-33*f/162)<1e-9)
    assert.equal(summary,usual)
    assert.equal(card,0)
  }
  const {usual,summary,card}=visitAt(120.25)
  assert.ok(usual>summary)
  assert.equal(summary,25)
  assert.equal(card,0)
})

test('The difference appears only after the usual-care median and remains visible through the dissolve',()=>{
  const stopped={usual:33,summary:25,card:0}
  assert.deepEqual(visitAt(120.9),stopped)
  assert.ok(visitAt(121.16).card>0&&visitAt(121.16).card<1)
  for(const t of [121.4,122.4,124.78]){
    const result=visitAt(t)
    assert.deepEqual(result,{...stopped,card:1})
    assert.equal(result.usual-result.summary,8)
  }
  assert.deepEqual(visitAt(116.82),{usual:0,summary:0,card:0})
})
