import test from 'node:test'
import assert from 'node:assert/strict'
import {dayAt,timelineAt,lift} from '../src/october/people/ledger.ts'
import {camera} from '../src/october/people/stage.ts'

test('the hanging signs descend in order and leave on the same yoke before the split-flap calendar runs',()=>{
  for(const [w,h] of [[320,844],[390,844],[880,918],[1920,1080],[2300,930]]){
    const {top}=camera(w,h,668,324,472,400)
    for(const at of [122.6,124.9]){
      assert.ok(lift(top,at-.73,at)+328<top)
      assert.ok(lift(top,at-.3,at)<200)
      assert.equal(lift(top,128.4,at),200)
      assert.ok(lift(top,129.48,at)+328<top)
    }
    for(let t=128.44;t<129.49;t+=1/60){
      assert.equal(lift(top,t,122.6),lift(top,t,124.9))
      assert.ok(lift(top,t+.01,122.6)<=lift(top,t,122.6))
    }
  }
})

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
