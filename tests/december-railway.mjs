import {test} from 'node:test'
import assert from 'node:assert/strict'
import {service,descent} from '../src/december/schedule.ts'
test('only the internal line departs, after the safety window and blade have cleared',()=>{
  let day=0
  for(let i=0;i<=800;i++){
    const t=i/60,a=service(t,false),b=service(t,true)
    if(t>=3.05){assert.equal(a.x,127);assert.equal(a.blade,1)}
    if(b.x>131){assert.equal(b.blade,0);assert.equal(b.signal,0);assert.equal(b.day,14)}
    if(b.day>0)assert.ok(descent(t)>.99)
    assert.ok(b.day>=day&&b.day<=14);day=b.day
  }
  assert.equal(day,14)
  assert.ok(service(12.8,true).x>360)
})
