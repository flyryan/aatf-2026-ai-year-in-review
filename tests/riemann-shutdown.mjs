import test from 'node:test'
import assert from 'node:assert/strict'
import {exposure} from '../src/riemann/letter.ts'
import {raster,contact} from '../src/riemann/switch.ts'
import {cuts} from '../src/riemann/story.ts'

test('the picture closes vertically, then horizontally, leaving a fading point before black',()=>{
  assert.deepEqual(raster(contact),{x:1,y:1,beam:0,ember:0})
  let last=raster(contact),line=0,point=0
  for(let i=1;i/60<cuts.black-contact;i++){
    const next=raster(contact+i/60)
    assert.ok(next.x<=last.x&&next.y<=last.y)
    if(next.y===0&&next.x>.7&&next.beam>.8)line++
    if(next.x===0&&next.ember>.5)point++
    assert.ok(next.y||next.beam||next.ember)
    last=next
  }
  assert.ok(line>=3&&point>=4)
  assert.deepEqual(raster(cuts.black),{x:0,y:0,beam:0,ember:0})
})

test('Alpöge’s words stay alone on black for one second before the credit',()=>{
  assert.deepEqual(exposure(19.76),{post:1,paper:1,white:0,move:0,by:0})
  let alone=0
  for(let i=cuts.post*60;i<cuts.spark*60;i++){
    const frame=exposure(i/60)
    if(frame.paper>.3)assert.equal(frame.move,0)
    if(frame.move===1){
      assert.deepEqual([frame.post,frame.paper,frame.white],[0,0,1])
      if(frame.by===0)alone++
    }
  }
  assert.ok(alone>=60&&alone<=61)
  assert.equal(exposure(25).by,1)
})
