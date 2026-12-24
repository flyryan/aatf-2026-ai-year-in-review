import test from 'node:test'
import assert from 'node:assert/strict'
import {shots,end,poem} from '../src/december/timing.ts'
import {sounds} from '../src/astra/sounds.ts'
import {sounds as sonnet} from '../src/opus/sounds.ts'
import guide from '../art/december/guide.json' with {type:'json'}
import listen from '../art/december/listen.json' with {type:'json'}
import {printFields} from '../tools/scene-guide/sections.mjs'

test('The review guide and the MP4 use exactly the same scenes',()=>{
  assert.deepEqual(Object.keys(guide),shots.map(s=>s.id))
  assert.equal(new Set(Object.values(guide).map(s=>s.title)).size,shots.length)
  const rows=printFields('December',shots,guide,{})
  assert.ok(rows[0].section)
  for(const [i,{id,start}] of shots.entries()){
    const {at,title,detail}=guide[id]
    assert.doesNotMatch(title,/[;#=\\\n]/,id)
    assert.ok(title.length&&detail.length,id)
    assert.ok(at>0&&start+at<(shots[i+1]?.start??end),id)
    assert.ok(Math.abs(Math.round(start*60)-start*60)<1e-8,id)
  }
})

test('December caption times stay inside the shot and leave time to read',()=>{
  const films={astra:sounds(),opus:sonnet()}
  assert.deepEqual(Object.keys(listen),shots.filter(s=>!films[s.id]).map(s=>s.id))
  for(const [i,{id,start:cut}] of shots.entries()){
    const start=id==='opus'?poem:cut,lines=films[id]??listen[id]
    assert.ok(lines.length||id==='opus',id)
    // Claude's film has a bar before its first beat.
    let previous=cut-start
    for(const [from,to,line] of lines){
      assert.ok(previous<=from+1e-6&&to>from,id)
      assert.ok(to+start<=(shots[i+1]?.start??end)+1e-6,id)
      assert.match(line,/^\[.+\]$/)
      assert.ok(line.length<=40&&line.length/(to-from)<=16,line)
      previous=to
    }
  }
})
