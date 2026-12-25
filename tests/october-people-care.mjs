import test from 'node:test'
import assert from 'node:assert/strict'
import {clinicView,hangs,lit,visitAt} from '../src/october/people/care.ts'
import {camera} from '../src/october/people/stage.ts'

test('The Dresden clocks run together until the summary group reaches its 25-minute median',()=>{
  const initial={usual:0,summary:0,card:0}
  assert.deepEqual(visitAt(114),initial)
  assert.deepEqual(visitAt(118.2),initial)
  for(let f=1;f<=120;f++){
    const {usual,summary,card}=visitAt(118.2+f/60)
    assert.ok(Math.abs(usual-33*f/162)<1e-9)
    assert.equal(summary,usual)
    assert.equal(card,0)
  }
  const {usual,summary,card}=visitAt(120.25)
  assert.ok(usual>summary)
  assert.equal(summary,25)
  assert.equal(card,0)
})

test('The difference appears only after the usual-care median and remains visible through the dissolve',()=>{
  const stopped={usual:33,summary:25,card:0}
  assert.deepEqual(visitAt(120.9),stopped)
  assert.ok(visitAt(121.16).card>0&&visitAt(121.16).card<1)
  for(const t of [121.4,122.4,124.78]){
    const result=visitAt(t)
    assert.deepEqual(result,{...stopped,card:1})
    assert.equal(result.usual-result.summary,8)
  }
  assert.deepEqual(visitAt(116.82),{usual:0,summary:0,card:0})
})

test('The board stays dark behind the headline while she reads, and is lit before the hands start',()=>{
  for(const t of [114,115.7,116.8])assert.equal(lit(t),0)
  for(const t of [117.7,118.2,122.4])assert.equal(lit(t),1)
})

test('The board hangs between the corner of the wall and the window, and ends whole in every picture',()=>{
  const [x,y,wide,high]=hangs
  assert.ok(x>388&&x+wide<729)
  // It covers the painted picture it hangs over.
  assert.ok(x<488&&x+wide>618&&y<174&&y+high>271)
  for(const [w,h] of [[1920,1080],[1024,768],[1080,1920],[2340,1080],[390,844],[844,390]]){
    for(const t of [118.2,120.25,121.4,122.4,124.7]){
      const v=clinicView(t),f=camera(w,h,v.x,v.y,v.sw,v.sh)
      const tall=f.width*h/w
      assert.ok(x>=f.left&&x+wide<=f.left+f.width,`${w}x${h} at ${t}: ${f.left} to ${f.left+f.width}`)
      assert.ok(y>=f.top&&y+high<=f.top+tall,`${w}x${h} at ${t}`)
    }
  }
})
