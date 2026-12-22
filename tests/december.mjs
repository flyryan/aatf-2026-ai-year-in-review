import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {paintings} from '../src/december/media.ts'
import test from 'node:test'
import sheet from '../art/december/cues.json' with {type:'json'}
import outline from '../research/outline/12.json' with {type:'json'}
import {start,shots,at,beat,bar,track,end,slots,guestAt,splice,cards,shotAt,captionAt} from '../src/december/timing.ts'
import {duration,caption} from '../src/astra/cues.ts'

test('December shots, caption holds and Sources share one musical clock',()=>{
  assert.equal(start,sheet.start)
  assert.equal(end,outline.seconds)
  assert.equal(sheet.bars*bar,end)
  const script=[outline,...outline.beats].filter(s=>s.film).map(s=>s.film)
  assert.deepEqual(script.map(s=>s.option),shots.map(s=>s.option))
  let bars=0,time=0
  for(const [i,shot] of shots.entries()){
    assert.equal(shotAt(shot.start),i)
    assert.equal(shot.bar,bars)
    assert.equal(Math.round(shot.start*48000),bars*Math.round(bar*48000))
    assert.equal(Math.round(shot.start),time)
    assert.equal(shotAt(shot.start+shot.hold),i)
    assert.ok(cards[shot.id].lines.length&&cards[shot.id].action)
    bars+=shot.bars
    time+=script[i].seconds
  }
  assert.equal(bars,sheet.bars)
  assert.equal(time,end)
  for(const [i,{start,still}] of track.entries()){
    assert.equal(captionAt(still),i)
    assert.ok((track[i+1]?.start??end)-start>=8*beat)
  }
})
test('the 36-bar Astra print leads directly into the scanner',()=>{
  assert.equal(cards.astra.lines.join(' ').replaceAll('*',''),caption)
  assert.ok(Math.abs(at.scanner-at.astra-duration)<1e-8)
})
test('a guest film can arrive without placeholder frames or displacing the introduction',()=>{
  assert.equal(shots[shotAt(guestAt)-1].id,slots[0].after)
  assert.equal(shots[shotAt(guestAt)].id,slots[0].before)
  for(const d of [0,57.6,60]){
    assert.deepEqual(splice(guestAt-.01,d),{cut:'december',time:guestAt-.01})
    if(d)assert.deepEqual(splice(guestAt,d),{cut:'opus',time:0})
    const back=splice(guestAt+d,d)
    assert.equal(back.cut,'december')
    assert.equal(shotAt(back.time),shotAt(at.pretraining))
    assert.equal(Math.round(splice(end+d,d).time*48000),end*48000)
  }
  assert.throws(()=>splice(1,60.01))
  assert.equal(shots.at(-1).id,slots[1].after)
})
test('every December painting ships in both formats the site serves',()=>{
  for(const name of paintings)for(const ext of ['webp','avif']){
    assert.ok(statSync('public/december/'+name+'.'+ext).size>1000,name+'.'+ext)
  }
})
