import test from 'node:test'
import assert from 'node:assert/strict'
import {exposure,arrival} from '../src/riemann/letter.ts'
import {raster,contact} from '../src/riemann/switch.ts'
import {cuts,stillTime} from '../src/riemann/story.ts'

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

test('The post appears on the chirp. Ink and paper fade in unison for 3.5 seconds',()=>{
  assert.equal(arrival(cuts.post+2/60),0)
  assert.ok(arrival(cuts.post+.2)>.5)
  assert.equal(arrival(cuts.post+.35),1)
  assert.deepEqual(exposure(19.76),{post:1,paper:1,white:0,move:0,by:0})
  let ink=0,paper=0,push=0
  for(let i=cuts.post*60;i<cuts.spark*60;i++){
    const frame=exposure(i/60)
    const prev=exposure((i-1)/60)
    assert.ok(frame.post<=prev.post&&frame.paper<=prev.paper)
    assert.ok(frame.white>=prev.white&&frame.move>=prev.move)
    if(frame.white>0&&frame.white<1)ink++
    if(frame.paper>0&&frame.paper<1)paper++
    if(frame.move>0&&frame.move<1)push++
    assert.equal(frame.paper,1-frame.white)
    if(frame.paper>.6)assert.equal(frame.move,0)
  }
  assert.equal(ink,209) // 210 intervals, excluding the two endpoints
  assert.equal(ink,paper)
  assert.equal(exposure(22).white,.5)
  assert.ok(push>=100)
})

test('Alpöge’s words stay alone on black for one second before the credit',()=>{
  let alone=0
  for(let i=cuts.post*60;i<cuts.spark*60;i++){
    const frame=exposure(i/60)
    if(frame.move===1){
      assert.deepEqual([frame.post,frame.paper,frame.white],[0,0,1])
      if(frame.by===0)alone++
    }
  }
  assert.ok(alone>=60&&alone<=61)
  assert.equal(exposure(stillTime(cuts.letter)).by,1)
  assert.equal(exposure(27.3).by,1)
})
