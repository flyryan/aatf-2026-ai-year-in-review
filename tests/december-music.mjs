import test from 'node:test'
import assert from 'node:assert/strict'
import {music,brassRoll,song,takes,turnLength} from '../src/december/reprise.ts'
import {score} from '../src/february/boxMechanism.ts'
import {at} from '../src/december/timing.ts'
import {flips} from '../src/december/music.ts'
test('December plays February’s phrase three times on the same cylinder, changing only the lead',()=>{
  const source=score.filter(([t])=>t<3.875)
  assert.deepEqual(music.slice(0,source.length),source)
  assert.equal(brassRoll.pinRows.length,source.length*takes)
  const head=song.slice(0,source.length)
  assert.ok(Math.abs(turnLength*takes-(at.agents-at.lyria))<1e-8)
  assert.deepEqual(flips,[turnLength,turnLength*2])
  for(const [i,[t,n,h]] of head.entries()){
    const lever=brassRoll.keys.find(k=>k.midi===n)
    assert.ok(lever.notes.some(([on])=>on*.8===t))
    assert.ok((t+h)<=3.201)
    for(let turn=1;turn<takes;turn++){
      const [back,note,duration]=song[i+turn*source.length]
      assert.equal(n,note)
      assert.equal(h,duration)
      assert.ok(Math.abs(back-t-turn*turnLength)<1e-8)
      assert.ok(lever.notes.some(([on])=>on*.8===back))
    }
  }
})
