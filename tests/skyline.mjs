import test from 'node:test'
import assert from 'node:assert/strict'
import {lights,district} from '../src/overture/vortex-city.ts'
import {windowsOnly} from '../src/september/window-study.ts'

test('each exposure starts on one of the same 10,000 windows, with its own orbit and timing',()=>{
  const city=district(),study=windowsOnly(city)
  const g=study.trails.geometry
  assert.equal(lights,10000)
  assert.ok(g.instanceCount>0&&g.instanceCount<lights)
  let j=0
  for(let i=0;i<lights;i++){
    if(city.variety[i*4]<.816&&city.flight[i*4]>=19)continue
    for(const key of ['flight','paths','variety']){
      const {itemSize:n,array}=g.getAttribute(key)
      assert.deepEqual(array.subarray(n*j,n*(j+1)),Float32Array.from(city[key].slice(n*i,n*(i+1))))
    }
    j++
  }
  assert.equal(j,g.instanceCount)
  g.dispose()
  study.dispose()
})
