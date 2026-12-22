import assert from 'node:assert/strict'
import test from 'node:test'
import {focus} from '../src/december/stage.ts'
import {amber,arrival,square,pages} from '../src/december/inquiry.ts'
test('the research cards settle before the camera tracks onto the next page',()=>{
  const times=Array.from({length:5},(_,i)=>arrival(i))
  assert.equal(new Set(times).size,5)
  assert.ok(Math.max(...times)+.8<3.41)
})
test('the unsure tally covers 43 percent of a complete grid',()=>{
  const slots=Array.from({length:100},(_,i)=>square(i))
  assert.equal(amber,43)
  assert.equal(slots.filter(s=>s.gold).length,43)
  assert.equal(new Set(slots.map(s=>s.row+','+s.col)).size,100)
  assert.ok(Math.max(...slots.map(s=>s.u))+.24<3)
})
test('the survey page has left a wide frame before the resignation headline arrives',()=>{
  for(const [w,h] of [[1920,1080],[1440,810],[1280,800]]){
    const {x,k,tall}=focus(w,h)
    assert.equal(tall,false)
    // The headline starts 5.8% in from the left edge. The page is 662 wide.
    const right=x+k*(pages(6.98,false).x+331)
    assert.ok(right<.058*w,w+' '+right/w)
  }
  // The second page still stops in the same place in both formats.
  for(const tall of [true,false]){const p=pages(7,tall);assert.equal(p.x+p.gap,23)}
})
