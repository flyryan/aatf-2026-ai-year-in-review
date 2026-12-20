import test from 'node:test'
import assert from 'node:assert/strict'
import {start,end,length,at,cuts,ids,still,overlap,current} from '../src/october/timing.ts'
import cues from '../art/october/cues.json' with {type:'json'}

test('October includes the filing between the diagnosis trial and the Pandoc comparison',()=>{
  assert.deepEqual(Array.from(new Set(cues.shots.map(x=>x.option))).sort((a,b)=>a-b),
    [...Array.from({length:23},(_,i)=>i+1),27])
  assert.equal(cues.shots.length,28)
  assert.equal(at.filing,146)
  assert.equal(at.pandoc,at.filing+8)
  assert.equal(start,cues.start)
  assert.equal(length,1086)
  assert.equal(new Set(ids).size,cuts.length)
  assert.deepEqual(cues.shots.map(x=>x.day),cues.shots.map(x=>x.day).sort((a,b)=>a-b))
})
test('each still falls inside the active scene with room for the camera change',()=>{
  assert.equal(cuts.length,still.length)
  assert.equal(cuts.length,overlap.length)
  for(const [i,t] of cuts.entries()){
    assert.equal(current(t),i)
    assert.equal(current(t-.001),Math.max(i-1,0))
    assert.equal(current(still[i]),i)
    assert.ok(still[i]>=t+overlap[i]+.05,ids[i])
    assert.ok(still[i]<(cuts[i+1]??end)-(overlap[i+1]??0)-.05,ids[i])
  }
})
