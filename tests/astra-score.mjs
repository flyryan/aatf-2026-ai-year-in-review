import test from 'node:test'
import assert from 'node:assert/strict'
import {program,movement,bar,contacts,melody} from '../src/astra/score/program.ts'
import {location,rate} from '../src/astra/score/transport.ts'
import {hits,duration,pitches} from '../src/astra/cues.ts'

test('The score carries every on-screen contact, including the unpitched ones',()=>{
  assert.deepEqual(contacts.map(c=>c[0]),Object.values(hits).flat())
  const pitch=t=>contacts.find(([at])=>at===t)[1]
  assert.deepEqual(hits.glass.map(pitch),pitches.reply)
  assert.deepEqual(hits.song.map(pitch),pitches.reply.map(p=>p-24))
  assert.ok(hits.desk.every(t=>pitch(t)===null))
  assert.equal(36*bar,duration)
  assert.deepEqual(melody([[10,74,3.5],[144,78,2]]),[[4,74,3.5*.4]])
})

test('Repeating a passage preserves the first and last audible samples',()=>{
  assert.equal(location(-3),0)
  assert.equal(location(94),duration)
  assert.equal(movement(duration),program.length-1)
  for(const [i,{start,stop}] of program.entries()){
    assert.equal(start,i?program[i-1].stop:0)
    assert.equal(movement(start),i)
    assert.equal(movement(stop-1/rate),i)
    assert.equal(location(stop,i),start)
    assert.ok(Math.abs(location(stop-1/rate,i)-(stop-1/rate))<1e-10)
    assert.ok(Math.abs(location(start+100*(stop-start)+.43,i)-(start+.43))<1e-10)
  }
  assert.equal(program.at(-1).stop,duration)
})
