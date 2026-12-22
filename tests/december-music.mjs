import test from 'node:test'
import assert from 'node:assert/strict'
import {music,brassRoll,song} from '../src/december/reprise.ts'
import {score} from '../src/february/boxMechanism.ts'
import {at} from '../src/december/timing.ts'
test('December repeats February’s phrase on the same cylinder, changing only the lead',()=>{
  const source=score.filter(([t])=>t<3.875)
  assert.deepEqual(music.slice(0,source.length),source)
  assert.equal(brassRoll.pinRows.length,source.length*2)
  const head=song.slice(0,source.length)
  for(const [i,[t,n,h]] of head.entries()){
    const [back,note,duration]=song[i+source.length]
    assert.equal(n,note)
    assert.equal(h,duration)
    assert.ok(Math.abs((back-t)-(at.agents-at.lyria)/2)<1e-8)
    const lever=brassRoll.keys.find(k=>k.midi===n)
    assert.ok(lever.notes.some(([on])=>on*.8===t))
    assert.ok(lever.notes.some(([on])=>on*.8===back))
    assert.ok((t+h)<=3.201)
  }
})
