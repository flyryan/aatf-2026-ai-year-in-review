import test from 'node:test'
import assert from 'node:assert/strict'
import {start,end,length,at,cuts,ids,still,overlap,current,stageTime} from '../src/october/timing.ts'
import cues from '../art/october/cues.json' with {type:'json'}

test('October includes the filing between the diagnosis trial and the Pandoc comparison',()=>{
  assert.deepEqual(Array.from(new Set(cues.shots.map(x=>x.option))).sort((a,b)=>a-b),
    [...Array.from({length:23},(_,i)=>i+1),27])
  assert.equal(cues.shots.length,27)
  assert.equal(at.filing,144)
  assert.equal(at.pandoc,at.filing+8)
  assert.equal(start,cues.start)
  assert.equal(length,1092)
  assert.equal(new Set(ids).size,cuts.length)
  const days=cues.shots.map(s=>s.day)
  assert.deepEqual(days,days.toSorted((a,b)=>a-b))
})

test('The October 6 result leads into the October 7 withdrawals without the later interview',()=>{
  const i=ids.indexOf('strip')
  assert.deepEqual(ids.slice(i,i+2),['strip','withdrawal'])
  assert.deepEqual(cues.shots.slice(i,i+2).map(s=>s.day),[6,7])
  assert.equal(at.withdrawal,38)
  assert.ok(!ids.includes('tao'))
  assert.equal(ids[ids.indexOf('patient')-1],'scam')
  assert.equal(at.patient,112)
  for(const [j,t] of cuts.entries()){
    const offset=t>=at.patient?-2:t>=at.firefly?8:0
    for(const lead of [-overlap[j],0,.67])assert.ok(Math.abs(stageTime(j,t+lead)-(t-offset+lead))<1e-8)
  }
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
