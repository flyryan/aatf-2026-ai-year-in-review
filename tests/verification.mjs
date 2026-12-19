import test from 'node:test'
import assert from 'node:assert/strict'
import modules from '../src/september/imports.json' with {type:'json'}
import {schedule,files,edges} from '../src/september/verification.ts'

test('the public proof diagram reaches each Navier–Stokes file once, excluding third-party libraries',()=>{
  assert.equal(files,753)
  assert.equal(edges,1986)
  const reached=new Set()
  function visit(i){
    if(reached.has(i))return
    reached.add(i)
    const [distance,rank,...imports]=modules[i]
    assert.equal(rank,imports.length?Math.max(...imports.map(j=>modules[j][1]))+1:0)
    assert.equal(imports.length,new Set(imports).size)
    for(const j of imports){
      assert.ok(modules[j][0]<=distance+1)
      assert.ok(schedule[j]<schedule[i])
      visit(j)
    }
  }
  visit(0)
  assert.equal(reached.size,files)
  assert.ok(schedule[0]>52&&schedule[0]<52.13)
})
