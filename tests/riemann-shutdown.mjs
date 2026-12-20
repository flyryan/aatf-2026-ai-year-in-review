import test from 'node:test'
import assert from 'node:assert/strict'
import {view} from '../src/riemann/light.ts'
import {framing,exposure,arrival} from '../src/riemann/letter.ts'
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
  assert.deepEqual(exposure(cuts.post+1.76),{post:1,paper:1,white:0,by:0})
  let ink=0,paper=0
  for(let i=cuts.post*60;i<cuts.spark*60;i++){
    const frame=exposure(i/60)
    const prev=exposure((i-1)/60)
    assert.ok(frame.post<=prev.post&&frame.paper<=prev.paper)
    assert.ok(frame.white>=prev.white)
    if(frame.white>0&&frame.white<1)ink++
    if(frame.paper>0&&frame.paper<1)paper++
    assert.equal(frame.paper,1-frame.white)
  }
  assert.equal(ink,209) // 210 intervals, excluding the two endpoints
  assert.equal(ink,paper)
  assert.equal(exposure(cuts.post+4).white,.5)
})

test('Alpöge’s words stay alone on black for one second before the credit',()=>{
  let alone=0
  for(let i=cuts.post*60;i<cuts.spark*60;i++){
    const frame=exposure(i/60)
    if(frame.white===1){
      assert.deepEqual([frame.post,frame.paper,frame.white],[0,0,1])
      if(frame.by===0)alone++
    }
  }
  assert.ok(alone>=60&&alone<=61)
  assert.equal(exposure(stillTime(cuts.letter)).by,1)
  assert.equal(exposure(cuts.post+9.3).by,1)
})

test('the camera waits for the attribution, then approaches the footnote over seven seconds',()=>{
  for(const [w,h] of [[1920,1080],[932,430],[980,980],[1280,1024],[390,844]]){
    const v=view(w,h),initial=framing(v,cuts.post)
    let moving=0,prev=initial
    for(let i=cuts.post*60;i<cuts.spark*60;i++){
      const t=i/60,next=framing(v,t)
      if(t<cuts.post+7.92)assert.deepEqual(next,initial)
      if(next.width!==prev.width||next.y!==prev.y)moving++
      assert.ok(next.width>=prev.width&&next.width/prev.width<1.002)
      assert.ok(next.y<=prev.y&&(prev.y-next.y)/v.h<.00032)
      prev=next
    }
    assert.ok(moving>=420)
    assert.ok(prev.width<=.86*v.w)
  }
})
