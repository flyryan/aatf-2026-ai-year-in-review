import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stageAt} from '../src/october/timing.ts'
import {span,bound,axis,aperture} from '../src/october/observatory.ts'
import {recall,coverTurn,returnCue} from '../src/october/recall.ts'
import {glass,contact,lights} from '../src/october/shutters.ts'

test('both glass curtains slide on the ellipse and the plotted points stay on the guide',()=>{
  for(let i=0;i<=216;i++){
    const b=bound(22.94+i/60)
    const y=contact(b)
    assert.ok(Math.abs((b/glass.rx)**2+(y/glass.ry)**2-1)<1e-7)
  }
  assert.ok(lights.length)
  for(const {x,y} of lights){
    assert.equal(x,glass.x)
    assert.ok(Math.abs(y-glass.y)<glass.ry)
  }
})

test('both edges close by one eighth and hold through the start of the return to the desk',()=>{
  assert.equal(bound(22.98),span/2)
  let last=span/2
  for(let i=0;i<109;i++){
    const b=bound(22.99+i/30)
    assert.ok(b<=last&&b>=3*span/8)
    last=b
  }
  for(const t of [26.49,29,stageAt.withdrawal,stageAt.withdrawal+.78])assert.equal(bound(t),span*3/8)
  for(const [w,h] of [[320,770],[390,844],[840,868],[1024,576],[2000,700]]){
    for(const t of [21,26,29,stageAt.withdrawal]){
      const [x,y]=axis(w,h,t)
      assert.ok(x>w*.4&&x<w*.81&&y>h*.28&&y<h*.71)
    }
  }
})
test('three different papers return to the left of the open 003 folder on their own cues',()=>{
  let previous=0
  for(let i=0;i<3;i++){
    const {ink,seal,fall,arrive}=returnCue(i)
    assert.ok(ink<seal&&seal<fall&&previous<fall&&fall<arrive)
    assert.equal(recall(i,fall).p,0)
    previous=arrive
    const release=31.2+.7*i
    assert.equal(recall(i,release).sign,1)
    assert.ok(recall(i,release).y<401)
    const copy=recall(i,arrive)
    assert.equal(copy.p,1)
    assert.ok(copy.x<317&&copy.x>275)
    assert.ok(copy.y>644&&copy.y<663)
    assert.equal(copy.x,recall(i,35).x)
  }
  assert.ok(previous<coverTurn[0]&&coverTurn[0]<coverTurn[1]&&coverTurn[1]<35)
})

test('the camera moves through the glass into the withdrawal without a hold or jump',()=>{
  for(const [w,h] of [[390,844],[1080,1080],[1920,1080]]){
    let last=aperture(w,h,stageAt.withdrawal-.8).width
    for(let frame=-47;frame<=46;frame++){
      const width=aperture(w,h,stageAt.withdrawal+frame/60).width
      assert.ok(width<last&&width>.995*last)
      last=width
    }
  }
})
