import test from 'node:test'
import assert from 'node:assert/strict'
import {beats,length,cues,words,stillTime} from '../src/september/story.ts'

test('the proof tells the same story at both widths and leaves room to read each cue',()=>{
  let end=0
  for(const b of beats){
    assert.ok(b.from>=end)
    assert.equal(words(b.wide),words(b.short))
    const text=words(b.wide)
    const seconds=Math.min(length,b.until)-b.from
    assert.ok(seconds>=text.split(' ').length/3.1,text)
    assert.ok(cues.some(([t,line])=>t===b.from&&line.endsWith(text)))
    assert.ok(b.still>=b.from&&b.still<=b.until)
    end=b.until
  }
  assert.ok(end>=length)
  assert.deepEqual(cues.map(([t])=>t),cues.map(([t])=>t).sort((a,b)=>a-b))
})

test('reduced motion never flashes an intermediate composition between captions',()=>{
  const snapshots=new Set()
  for(let frame=0;frame<length*60;frame++)snapshots.add(stillTime(frame/60))
  assert.deepEqual([...snapshots].sort((a,b)=>a-b),[...beats.map(b=>b.still),39.52].sort((a,b)=>a-b))
})
