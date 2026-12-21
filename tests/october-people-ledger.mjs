import test from 'node:test'
import assert from 'node:assert/strict'
import {dayAt,timelineAt} from '../src/october/people/ledger.ts'

test('PHP calendar steps back from disclosure to the reported attempt in four ticks',()=>{
  assert.equal(dayAt(128.2),21)
  for(let i=0;i<4;i++){
    const at=131.30+i*.65
    assert.equal(dayAt(at-.001),21-i)
    assert.equal(dayAt(at+.001),20-i)
    assert.equal(timelineAt(at-.001).days,i)
    assert.equal(timelineAt(at+.001).days,i+1)
  }
  assert.equal(dayAt(138.78),17)
})

test('One calendar holds the public warning as the other moves back, then the plate shows the gap',()=>{
  const opening=timelineAt(129.2)
  assert.equal(opening.left,opening.right)
  assert.equal(opening.days,0)
  const open=timelineAt(131.43)
  assert.equal(open.part,1)
  assert.ok(open.left+212<open.right)
  let rewind=0
  for(let i=0;i<150;i++){
    const t=131+i/60,frame=timelineAt(t)
    assert.ok(frame.rewind>=rewind&&frame.rewind<=4)
    rewind=frame.rewind
    assert.equal(frame.flip,0)
    if(t>=131.43)assert.equal(frame.right,open.right)
  }
  assert.ok(timelineAt(133.9).flip>0&&timelineAt(133.9).flip<1)
  const end=timelineAt(134.2)
  assert.equal(end.days,4)
  assert.equal(end.flip,1)
  assert.equal(end.rewind,4)
  assert.deepEqual(timelineAt(139.78),end)
})
