import test from 'node:test'
import assert from 'node:assert/strict'
import {start,end,length,at,cuts,ids,still,overlap,current,stageTime} from '../src/october/timing.ts'
import cues from '../art/october/cues.json' with {type:'json'}

test('October keeps the IPO between diagnosis and Pandoc and moves the scam detector to Sources',()=>{
  assert.deepEqual(Array.from(new Set(cues.shots.map(x=>x.option))).sort((a,b)=>a-b),
    [...Array.from({length:22},(_,i)=>i+1).filter(n=>n!==20),27,29])
  assert.equal(cues.shots.length,30)
  assert.equal(at.filing,216)
  assert.equal(at.pandoc,at.filing+8)
  assert.equal(start,cues.start)
  assert.equal(length,1172)
  assert.equal(new Set(ids).size,cuts.length)
  // The monitor replaced an October 8 story in place. It happened two days
  // earlier. It is the only scene out of date order, between the telescope
  // that lights it and the notebook it leaves on the desk.
  const i=ids.indexOf('monitor')
  assert.deepEqual(ids.slice(i-1,i+2),['ultraviolet','monitor','physics'])
  assert.deepEqual(cues.shots.slice(i-1,i+2).map(s=>s.day),[8,6,9])
  const days=cues.shots.filter(s=>s.id!=='monitor').map(s=>s.day)
  assert.deepEqual(days,days.toSorted((a,b)=>a-b))
})

test('seven movements of October 6 and the correction share one continuous clock',()=>{
  const s=ids.indexOf('library'),e=ids.indexOf('storm')
  assert.deepEqual(ids.slice(s,e),['library','deluge','hours','colors','witness','moonrise','strip','withdrawal'])
  assert.deepEqual(cues.shots.slice(s,e).map(s=>s.day),[6,6,6,6,6,6,6,7])
  assert.equal(at.storm-at.library,87)
  assert.equal(at.withdrawal-at.library,78)
  assert.ok(at.strip-at.library>=60)
  assert.ok(!ids.includes('tao')&&!ids.includes('scam')&&!ids.includes('bookmarks'))
  assert.equal(at.genie-at.eth,23)
  assert.equal(ids[ids.indexOf('patient')-1],'cornhole')
  assert.equal(at.patient,177)
  const stage=[0,5,20,29,45,54,65,74,82,98,35,44,53,62,63,70,77,83,90,114,122,129,138,146,154,164,173,180,188,205]
  for(const [j,t] of cuts.entries()){
    for(const lead of [-overlap[j],0,.67])assert.ok(Math.abs(stageTime(j,t+lead)-(stage[j]+lead))<1e-8)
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
