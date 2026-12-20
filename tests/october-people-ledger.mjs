import test from 'node:test'
import assert from 'node:assert/strict'
import {dayAt} from '../src/october/people/ledger.ts'

test('PHP calendar steps back from disclosure to the reported attempt in four ticks',()=>{
  assert.equal(dayAt(128.2),21)
  for(let i=0;i<4;i++){
    const at=131.30+i*.65
    assert.equal(dayAt(at-.001),21-i)
    assert.equal(dayAt(at+.001),20-i)
  }
  assert.equal(dayAt(138.78),17)
})
