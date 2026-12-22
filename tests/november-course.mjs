import test from 'node:test'
import assert from 'node:assert/strict'
import {viewOfCourse,horizonOf,sea,millZ,shoreX,shoreY,foot,neck,roll} from '../src/november/finale/course.ts'

const times=Array.from({length:613},(_,i)=>313.5+i/60)
test('the foot of the mill’s cliff is on the water in every frame',()=>{
  const lowest=Math.max(...foot.map(p=>p[1]))
  assert.ok(Math.abs(shoreY(lowest)-sea)<.01)
  for(const t of times){
    const v=viewOfCourse(t)
    for(const [x,y] of foot){
      // Follow the sight line through the painted waterline down to the
      // sea. It lands beside the rock, never out in front of it.
      const drop=(v.height-sea)/(v.height-shoreY(y))
      const z=v.z+(millZ-v.z)*drop
      assert.ok(z>millZ-.02&&z<millZ+6.5,'waterline at '+z+' at '+t)
      const a=v.pt(shoreX(x),shoreY(y),millZ),b=v.pt(v.x+(shoreX(x)-v.x)*drop,sea,z)
      assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6)
    }
  }
})
test('the painted horizon and the water share one camera through the whole shot',()=>{
  for(const t of times){
    const v=viewOfCourse(t)
    if(v.pitch>1.2)break
    assert.ok(Math.abs(v.pt(0,sea,v.z+1e7)[1]-horizonOf(v))<.01)
  }
})
test('land carries the rails from the tee to the mill, wider than the boards',()=>{
  for(let z=-2;z<=11;z+=.02)for(const side of [-1,1])assert.ok(neck(z,side)*side>1.647+.2)
  assert.ok(roll(323.4).cupZ<millZ)
})
