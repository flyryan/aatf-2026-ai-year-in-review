import test from 'node:test'
import assert from 'node:assert/strict'
import {filing,readingDesk,target,cabinet} from '../src/september/file-motion.ts'
import {still} from '../src/september/timing.ts'

test('the brass guides stay stationary until the drawer is open and never turn through the stack',()=>{
  assert.equal(filing(160.67).run,0)
  assert.equal(filing(161.54).rise,0)
  assert.equal(filing(167.48).rise,0)
  assert.equal(filing(168.12).run,0)
  for(let i=0;i<=960;i++){
    const a=filing(160+i/120)
    if(a.rise>0)assert.equal(a.run,185)
    if(a.turn>0)assert.ok(a.rise>100)
    const {z,point}=a.sheet(target)
    assert.deepEqual(point(0,81),cabinet(0,92-a.rise,z))
    assert.ok(point(-51,80)[0]<point(51,80)[0])
    if(a.turn>0)assert.ok(point(0,81)[1]<a.sheet(target-1).point(0,-7)[1])
  }
})

test('the entire Medicare file stays visible on desktop and phone for the reading hold',()=>{
  assert.equal(filing(still[15]).turn,1)
  for(const w of [.4,.49,.5625,.75,1.1,1.12,1.365,1.6,16/9,21/9,31/9]){
    for(let i=0;i<=89;i++){
      const t=162.98+i/30,s=filing(t),camera=readingDesk(w,1,t)
      const p=s.sheet(target).point
      assert.equal(s.turn,1)
      for(const a of [-52,52])for(const b of [-7,85]){
        const [x,y]=p(a,b),left=(x-camera.left)/camera.width,top=w*(y-camera.top)/camera.width
        assert.ok(left>(w<1.12?.04:.445)&&left<.966)
        assert.ok(top>(w<1.12?.306:.077)&&top<.94)
      }
    }
  }
})

test('the raised tab clears the last line of the caption while turning on tablets',()=>{
  // The caption starts at .057h and can occupy .319h plus descenders.
  for(const aspect of [.71,.75,.8,.9,1,780/710,1.119]){
    for(let i=0;i<=620;i++){
      const t=161.18+i/100
      const {width,top}=readingDesk(aspect,1,t)
      const point=filing(t).sheet(target).point
      for(const [x,y,z] of [[-47,-7,-2],[-18,-7,-2],[-51,0,0],[51,0,0]]){
        const edge=(point(x,y,z)[1]-top)*aspect/width
        assert.ok(edge>.401,`tab at ${edge.toFixed(3)} on aspect ${aspect} at ${t}`)
      }
    }
  }
})
