import test from 'node:test'
import assert from 'node:assert/strict'
import {buildAt} from '../src/october/people/printer.ts'

test('AccessSlice print advances at the nozzle and ends with a clear parked carriage',()=>{
  let last=512
  for(let i=0;i<235;i++){
    const {x,y,layer}=buildAt(71.8+i/60)
    assert.ok(layer<=last)
    assert.ok(Math.abs(y-layer)<1e-6)
    if(layer<=432)assert.ok(Math.hypot(556-x,432-y)<=62.001)
    else assert.ok(Math.abs(556-x)<=69)
    last=layer
  }
  assert.equal(last,370)
  const {x,y}=buildAt(76.15)
  assert.ok(x>556+69&&y<last)
  assert.deepEqual(buildAt(78),buildAt(76.15))
})
