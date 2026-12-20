import assert from 'node:assert/strict'
import test from 'node:test'
import {impact,lidView,release,retrieve} from '../src/september/reach.ts'

test('the lid shows its exterior at rest and turns edge on before revealing the gasket',()=>{
  const at=t=>lidView(retrieve(t).lid)
  assert.deepEqual(at(170.5),{angle:0,depth:9,cap:-8})
  assert.deepEqual(at(174),at(170.5))
  for(const t of [release,impact]){
    assert.equal(at(t).cap,0)
    assert.ok(at(t).depth<0)
  }
  let turns=0
  for(let frame=1;frame<=180;frame++){
    const t=171+frame/60
    const a=at(t-1/60),b=at(t)
    if(a.cap!==b.cap){
      assert.ok(a.depth*b.depth<=0)
      turns++
    }
  }
  assert.equal(turns,2)
})
