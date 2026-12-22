import test from 'node:test'
import assert from 'node:assert/strict'
import {numbers,sockets,turnOn,rows,rule} from '../src/december/measure.ts'
test('all the digits visible on the adding tapes are correct',()=>{
  for(const [i,n] of [Math.E,Math.PI,Math.E+Math.PI].entries()){
    assert.equal(String(n).slice(0,9),numbers[i].slice(0,9))
  }
})
test('the AgentX comparison resolves to seventeen with time to read it',()=>{
  assert.equal(sockets,17)
  for(let i=1;i<sockets;i++)assert.ok(turnOn(i)>turnOn(i-1))
  assert.ok(turnOn(sockets-1)<4)
})
test('the first chip label has room below the heading rule',()=>{
  // Labels sit 72 above each row. Their capitals are about 25 tall.
  assert.ok(rows[0]-72-25-rule>=40)
  assert.ok(rows[1]-rows[0]>190)
})
