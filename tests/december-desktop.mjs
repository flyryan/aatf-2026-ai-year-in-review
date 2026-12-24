import test from 'node:test'
import assert from 'node:assert/strict'
import {flight,answer,turned} from '../src/december/desktop.ts'

const [over,turns]=answer

test('Qwen4’s answer names what the plane in the clip does, while it does it',()=>{
  // Over the ocean it still flies to the right.
  for(const [t] of over)assert.ok(Math.abs(flight(t).angle)<Math.PI/4,t+': '+flight(t).angle)
  // The turn begins with "turns" and has brought it round at "sunrise".
  const at=word=>turns.find(([,w])=>w===word)[0]
  assert.ok(flight(at('turns')).angle<-.75)
  const {at:[x,y],angle}=flight(at('sunrise.')),[sx,sy]=flight(99).at
  const off=Math.atan2(sy-y,sx-x)-angle
  assert.ok(Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))<.35,'it heads '+off+' past the sun')
  // It stays large enough to see until the last word has been read.
  assert.ok(flight(at('sunrise.')+.6).size>35)
})
test('The whole answer stands for more than a second before the next picture',()=>{
  const times=answer.flat().map(([t])=>t)
  assert.deepEqual(times,[...times].sort((a,b)=>a-b))
  assert.ok(10.4-times.at(-1)>1)
})
test('The fans speed up without seeming to stand still or run backwards',()=>{
  // Nine blades: beyond half their distance in one frame the eye turns them round.
  const step=1/60
  for(let t=0;t<11.2;t+=step){
    const d=turned(t+step)-turned(t)
    assert.ok(d>0&&d<Math.PI/9,t+': '+d)
  }
  assert.ok(turned(8.1)-turned(8)>2*(turned(5.1)-turned(5)))
})
