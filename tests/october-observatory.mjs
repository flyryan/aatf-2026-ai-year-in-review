import {test} from 'node:test'
import assert from 'node:assert/strict'
import {span,bound,axis} from '../src/october/observatory.ts'
import {recall} from '../src/october/recall.ts'

test('both edges close by one eighth and remain fixed in the October 15 return',()=>{
  assert.equal(bound(22.98),span/2)
  let last=span/2
  for(let i=0;i<109;i++){
    const b=bound(22.99+i/30)
    assert.ok(b<=last&&b>=3*span/8)
    last=b
  }
  for(const t of [26.49,29,104,113])assert.equal(bound(t),span*3/8)
  for(const [w,h] of [[320,770],[390,844],[840,868],[1024,576],[2000,700]]){
    for(const t of [21,26,105,113]){
      const [x,y]=axis(w,h,t)
      assert.ok(x>w*.4&&x<w*.81&&y>h*.28&&y<h*.71)
    }
  }
})
test('three different papers return to the left of the open 003 folder on their own cues',()=>{
  for(let i=0;i<3;i++){
    const {arrive}=recall(i,30)
    const release=31.2+.7*i
    assert.equal(recall(i,release).sign,1)
    assert.ok(recall(i,release).y<401)
    const copy=recall(i,arrive)
    assert.equal(copy.p,1)
    assert.ok(copy.x<317&&copy.x>275)
    assert.ok(copy.y>644&&copy.y<663)
    assert.equal(copy.x,recall(i,35).x)
  }
})
