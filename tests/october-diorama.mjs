import {test} from 'node:test'
import assert from 'node:assert/strict'
import {toss,people,agreement,baseline,observed,reading} from '../src/october/diorama.ts'

test('the coin always clears the question and settles dollar-side up at the recorded contact',()=>{
  for(let t=180.8;t<182.4;t+=1/120){
    const {y,r}=toss(t)
    assert.ok(y-r>185)
  }
  const up=toss(182.45)
  assert.ok(up.cos>0)
  assert.equal(up.rise,0)
  assert.ok(Math.abs(up.y-toss(187.5).y)<.1)
  assert.equal(up.x,toss(187.5).x)
})
test('five mechanical banks of ten mark the analyst count, separately from the four choices',()=>{
  assert.equal(new Set(people.map(p=>p.x+','+p.y)).size,50)
  assert.deepEqual([...new Set(people.map(p=>p.stop))],[183.13,183.79,184.47,185.14,185.89])
})
test('the dial compares choices with chance without recounting people',()=>{
  assert.equal(agreement(186.16),0)
  assert.equal(baseline,.5)
  assert.equal(observed,.86)
  let last=0
  for(let t=187;t<192.87;t+=.01){
    const v=agreement(t)
    assert.ok(v>=last&&v<=observed)
    last=v
    for(const [w,h] of [[1280,720],[970,920],[390,844]]){
      const [x,y]=reading(w,h,t)
      assert.ok(x>w*.1&&x<w*.97&&y>h*.13&&y<h*.83)
    }
  }
  assert.equal(agreement(189.48),observed)
  assert.ok(agreement(188.63)>baseline)
})
