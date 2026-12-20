import test from 'node:test'
import assert from 'node:assert/strict'
import {pane,scanY,focus} from '../src/september/aperture.ts'

test('the scanner settles on the window before the optics deploy',()=>{
  assert.ok(scanY(pane[0],195.68)<pane[1])
  assert.equal(scanY(pane[0],195.71),pane[1])
  assert.equal(focus(195.71,false,652).radius,0)
  assert.equal(focus(195.92,false,652).reveal,0)
  for(let i=0;i<200;i++){
    const a=focus(195.71+i/60,false,652),b=focus(195.71+(i+1)/60,false,652)
    assert.ok(b.radius>=a.radius&&b.radius-a.radius<2.3)
    assert.ok(b.magnification>=a.magnification)
  }
})

test('the inspection ring clears the left edge and the skunk on a phone',()=>{
  for(let width=192;width<680;width+=6){
    for(let i=0;i<=78;i++){
      const t=195.71+i/19
      const q=focus(t,true,width)
      const center=.43*width-310+pane[0]
      assert.ok(center-q.radius*1.04>width*.034)
      assert.ok(center+q.radius*1.04<width*.58)
    }
  }
})

test('the scan reveals the exposed edge as it traverses the patient record',()=>{
  assert.equal(focus(197.27,false,652).found,0)
  const mid=focus(197.37,false,652)
  assert.ok(Math.abs(mid.beam)<1e-6)
  assert.ok(mid.found>0&&mid.found<1)
  assert.equal(focus(197.5,true,232).found,1)
  assert.equal(focus(200,false,652).found,1)
})
