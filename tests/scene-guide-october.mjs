import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {overlap} from '../src/october/timing.ts'

const read=name=>JSON.parse(readFileSync(new URL('../art/october/'+name+'.json',import.meta.url)))
const {shots,duration}=read('cues'),descriptions=read('guide')

test('October’s 30 guide entries have distinct titles and show frames clear of adjacent shots',()=>{
  assert.equal(shots.length,30)
  assert.deepEqual(Object.keys(descriptions),shots.map(s=>s.id))
  assert.equal(new Set(Object.values(descriptions).map(d=>d.title)).size,shots.length)
  for(const [i,{id,start}] of shots.entries()){
    const {at,title,detail}=descriptions[id],end=shots[i+1]?.start??duration
    assert.ok(title.trim()&&detail.trim(),id)
    assert.ok(at>overlap[i]&&start+at<end-(overlap[i+1]??0),id)
  }
})
