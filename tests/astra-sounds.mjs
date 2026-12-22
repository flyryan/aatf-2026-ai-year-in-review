import test from 'node:test'
import assert from 'node:assert/strict'
import {sounds,soundAt} from '../src/astra/sounds.ts'
import {hits,duration} from '../src/astra/cues.ts'
import {loopLength} from '../src/astra/roller.ts'
import {captions} from '../tools/astra/captions.mjs'

test('Sound captions follow the performance, even on a backward seek',()=>{
  for(const loop of [true,false]){
    let last=0
    const script=sounds(loop)
    for(const [from,to,line] of script){
      assert.ok(last<=from&&to>from,line)
      assert.ok(line.length/(to-from)<=16,line)
      assert.ok(line.length<=40,line)
      if(!loop){
        assert.equal(soundAt(to),'')
        assert.equal(soundAt(from),line)
      }
      last=to
    }
    assert.ok(Math.abs(last+.1-(loop?loopLength:duration))<1e-6)
    const printed=captions(loop).trim().split('\n\n')
    assert.deepEqual(printed.map(c=>c.split('\n')[2]),script.map(c=>c[2]))
  }
  assert.equal(soundAt(-1),'')
  assert.equal(soundAt(0),'')
  assert.equal(soundAt(duration),'')
  assert.match(soundAt(hits.song[0]),/half speed/)
  assert.match(soundAt(hits.reply[0]),/echo/)
  assert.match(soundAt(hits.glass[0]),/glass/)
  assert.match(soundAt(hits.desk[0]),/wood/)
  assert.deepEqual(sounds(true).slice(0,-1),sounds().slice(0,-1))
})
