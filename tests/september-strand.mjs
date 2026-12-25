import assert from 'node:assert/strict'
import test from 'node:test'
import {halves,lap} from '../src/september/glass.ts'
import {at} from '../src/september/timing.ts'

test('The front and back of each strand meet at the edge of the coil, without a gap',()=>{
  for(let t=at.enzyme-1;t<at.hearing+1;t+=1/20)for(const i of [0,1]){
    const list=halves(t,i,-760,1240)
    assert.ok(list[0].from<=-760&&list.at(-1).to>=1240)
    for(let k=1;k<list.length;k++){
      const a=list[k-1],b=list[k]
      assert.notEqual(a.front,b.front)
      // The one behind runs on one step under the one in front.
      assert.ok(Math.abs(a.to-b.from-lap)<1e-6,t+': '+(a.to-b.from))
    }
  }
})

test('The place where a strand turns to the back moves evenly with it',()=>{
  // It used to wait for the next of the points that drew the strand.
  const edges=t=>halves(t,0,-760,1240).filter(h=>h.front).map(h=>h.from)
  for(let t=at.enzyme;t<at.hearing;t+=1/60){
    const now=edges(t),next=edges(t+1/60),after=edges(t+2/60)
    const move=(a,b)=>Math.min(...b.map(x=>Math.abs(x-a[3])))
    assert.ok(Math.abs(move(now,next)-move(next,after))<.6,String(t))
  }
})
