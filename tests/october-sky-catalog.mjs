import {test} from 'node:test'
import assert from 'node:assert/strict'
import {composition,count,costs,facts,volume} from '../src/october/sky/catalog.ts'

test('The 32-book catalog retains six facts per book and both cost reductions',()=>{
  assert.equal(count,32)
  assert.equal(facts,6)
  assert.deepEqual(costs.map(c=>[c.time,c.amount]),[[50.36,'$36.21+'],[52.27,'$1.24'],[54.04,'$0.47']])
  const locations=new Set()
  for(let i=0;i<count;i++){
    const v=volume(50.36,i)
    assert.equal(v.open,1)
    assert.equal(v.visible,1)
    locations.add([v.x,v.y].join(','))
  }
  assert.equal(locations.size,count)
})

test('No volume changes sides abruptly as it leaves the shelves',()=>{
  for(let i=0;i<count;i++){
    let p=volume(48.6,i)
    for(let j=1;j<=780;j++){
      const q=volume(48.6+j/100,i)
      assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<6,'book '+i+' at '+j)
      p=q
    }
    assert.equal(p.visible,i===count-1?1:0)
  }
})

test('The last cover lands with its spine on the gutter and clears the captions',()=>{
  const {x,y,width,roll,yaw}=volume(55.85,count-1)
  assert.equal(x-width/2,0)
  assert.equal(y,0)
  assert.equal(Math.hypot(roll,yaw),0)
  for(const [w,h] of [[390,844],[844,390],[1024,768],[1024,1024],[1280,720],[2560,1080]]){
    const {x,y,unit}=composition(w,h)
    assert.ok(x-unit*width>w*(w/h<1.12?0:.43))
    assert.ok(y-unit*154>h*(w/h<1.12?.37:0))
    assert.ok(x+unit*width<w)
    assert.ok(y+unit*154<h*.895)
  }
})
