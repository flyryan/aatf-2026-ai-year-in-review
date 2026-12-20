import {test} from 'node:test'
import assert from 'node:assert/strict'
import {toss,people} from '../src/october/diorama.ts'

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
