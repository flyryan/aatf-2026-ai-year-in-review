import assert from 'node:assert/strict'
import test from 'node:test'
import {offices,storeys,towers,groups} from '../src/december/windows.ts'
test('the office lights advance through every team once',()=>{
  assert.equal(towers.length*offices*storeys,43000)
  const count=t=>towers.reduce((n,r)=>n+10*groups(t,r),0)
  let prior=count(0)
  assert.equal(prior,0)
  for(let t=.1;t<5.6;t+=.1){
    assert.ok(count(t)>=prior)
    prior=count(t)
  }
  assert.equal(prior,43000)
  assert.equal(towers.filter(t=>t.main).length,1)
})
