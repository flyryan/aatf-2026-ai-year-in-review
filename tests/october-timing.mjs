import test from 'node:test'
import assert from 'node:assert/strict'
import {start,end,length,at,cuts,ids,still,overlap,current,stageTime} from '../src/october/timing.ts'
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
  const days=cues.shots.filter(s=>s.id!=='tao').map(s=>s.day)
  assert.deepEqual(days,days.toSorted((a,b)=>a-b))
})

test('Tao responds directly after QRH, with the recording date kept separate',()=>{
  const i=ids.indexOf('tao')
  assert.deepEqual(ids.slice(i-1,i+2),['strip','tao','withdrawal'])
  assert.deepEqual(cues.shots.slice(i-1,i+2).map(s=>s.day),[6,15,7])
  assert.equal(cuts[i+1]-at.tao,10)
  for(const [j,t] of cuts.entries()){
    const offset=t>=at.withdrawal&&t<at.patient?10:0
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
