import test from 'node:test'
import assert from 'node:assert/strict'
import {hits,pitches,duration,decay,cues,credit} from '../src/astra/cues.ts'

test('Astra stays inside a minute with sample- and frame-aligned impacts',()=>{
  assert.equal(duration,57.6)
  assert.match(credit,/GPT-6\.3 Astra.*6 hours.*on its own/)
  for(const attacks of [cues.map(([time])=>time),...Object.values(hits)]){
    for(const [j,t] of attacks.entries()){
      assert(t>=0&&t<duration)
      assert(!j||t>attacks[j-1])
      for(const rate of [30,60,48000])assert(Math.abs(t*rate-Math.round(t*rate))<1e-8)
    }
  }
  for(const [name,line] of Object.entries(pitches))assert.equal(hits[name].length,line.length)
  assert.equal(decay(0,hits.glass,1),0)
  assert.equal(decay(hits.glass[2],hits.glass,1),1)
})

test('The whale answers the rhythm on the glass in double time values',()=>{
  const rhythm=(p,k=1)=>hits[p].slice(0,5).map(t=>Math.round(100*(t-hits[p][0])/k))
  for(const part of ['reply','bells','song','return'])
    assert.deepEqual(rhythm(part,part==='song'?2:1),rhythm('glass'))
  assert.deepEqual(pitches.reply,pitches.song.map(n=>n+12))
  assert.deepEqual(pitches.reply,pitches.return)
})
