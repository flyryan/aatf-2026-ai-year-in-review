import assert from 'node:assert/strict'
import test from 'node:test'
import {focus} from '../src/december/stage.ts'
import {amber,arrival,landing,drop,order,square,pages,job,dropped} from '../src/december/inquiry.ts'
import {drawn} from '../src/december/genome.ts'
import {at} from '../src/december/timing.ts'
test('each find is drawn in full before it becomes a card, and all are filed before the test',()=>{
  const length=at.oversight-at.grants
  for(const [i,[from,to]] of drawn.entries()){
    if(i)assert.ok(from>drawn[i-1][1])
    assert.ok(to-from>=1&&to<arrival(order[i]))
  }
  const landed=order.map(i=>arrival(i)+landing)
  assert.ok(Math.max(...landed)<drop&&drop+1<length)
})
test('Codex drops every image before it says it is done, and the form comes after',()=>{
  assert.equal(dropped.length,6)
  assert.ok(Math.min(...dropped)>job.scan[0]&&Math.max(...dropped)<job.scan[1])
  assert.ok(job.scan[1]<job.done&&job.done<job.form&&job.form+.62<job.mark)
})
test('the unsure tally covers 43 percent of a complete grid',()=>{
  const slots=Array.from({length:100},(_,i)=>square(i))
  assert.equal(amber,43)
  assert.equal(slots.filter(s=>s.gold).length,43)
  assert.equal(new Set(slots.map(s=>s.row+','+s.col)).size,100)
  assert.ok(Math.min(...slots.map(s=>s.u))>job.mark+.3)
  assert.ok(Math.max(...slots.map(s=>s.u))+.24<6.5)
})
test('the tally has left a wide frame before the resignation headline arrives',()=>{
  for(const [w,h] of [[1920,1080],[1440,810],[1280,800]]){
    const {x,k,tall}=focus(w,h)
    assert.equal(tall,false)
    // The headline starts 5.8% in from the left edge. The page is 662 wide.
    const right=x+k*(pages(10.18,false).x+331)
    assert.ok(right<.058*w,w+' '+right/w)
  }
  // The second page still stops in the same place in both formats.
  for(const tall of [true,false]){const p=pages(10.2,tall);assert.equal(p.x+p.gap,23)}
})
