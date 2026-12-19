import test from 'node:test'
import assert from 'node:assert/strict'
import {trials,track,sweep} from '../src/september/orbit.ts'

test('one week of Sol scores uses the same scale and pairs each result with its own cost',()=>{
  assert.deepEqual(trials.map(t=>[t.name,t.score,t.cost]),[['GPT‑6 Sol',.276,12.18],['GPT‑6.1 Sol',.57,5.47]])
  for(const [i,trial] of trials.entries()){
    assert.equal(sweep(i,trial.begin),0)
    assert.ok(Math.abs(sweep(i,(trial.begin+trial.stop)/2)-trial.score/2)<1e-12)
    assert.equal(sweep(i,trial.stop),trial.score)
    assert.equal(sweep(i,191.67),trial.score)
  }
  assert.equal(sweep(1,trials[0].stop),0)
})

test('the two sides of each tilted orbit pass behind and in front of the sun',()=>{
  for(const r of [68,109,139]){
    const view=track(-.21,.87,-.23)
    const a=view(r,0),b=view(r,1)
    assert.ok(Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1])<1e-10)
    for(let i=0;i<100;i++){
      const front=view(r,i/100),back=view(r,i/100+.5)
      assert.ok(Math.abs(front.depth+back.depth)<1e-10)
      assert.equal(front.k>back.k,front.depth>back.depth)
      for(const j of [0,1])assert.ok(Math.abs(front.p[j]/front.k+back.p[j]/back.k)<1e-10)
    }
  }
})
