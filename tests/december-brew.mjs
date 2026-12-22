import test from 'node:test'
import assert from 'node:assert/strict'
import {brew,pulls} from '../src/december/brewer.ts'
test('only change the grind between shots and only while holding the dial',()=>{
  for(let f=0;f<288;f++){
    const t=f/60
    const m=brew(t)
    if(m.dial>0&&m.dial<1){
      assert.equal(m.grip,1)
      assert.equal(m.reach,1)
      assert.equal(m.pressure,0)
    }
    for(const [i,[on,off]] of pulls.entries()){
      if(t>=on&&t<off)assert.equal(m.cups,i)
    }
  }
  assert.equal(brew(4.18).reach,0)
})
