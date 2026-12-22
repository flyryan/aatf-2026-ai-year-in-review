import test from 'node:test'
import assert from 'node:assert/strict'
import {brew,pulls,clock,seconds} from '../src/december/brewer.ts'
test('only change the grind between shots and only while holding the dial',()=>{
  for(let f=0;f<480;f++){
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
  assert.equal(brew(pulls[1][0]+.05).reach,0)
})
test('one clock times both shots, and only the second reaches the target band',()=>{
  assert.deepEqual(seconds,[19,24])
  const rate=pulls.map(([on,off],i)=>seconds[i]/(off-on))
  assert.ok(Math.abs(rate[0]-rate[1])<1e-9)
  for(const [i,[on,off]] of pulls.entries()){
    assert.equal(clock(on).value,0)
    assert.equal(clock(off).value,seconds[i])
    assert.equal(clock(off).done,true)
  }
})
