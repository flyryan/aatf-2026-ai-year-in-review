import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {paintings} from '../src/december/media.ts'
import test from 'node:test'
import sheet from '../art/december/cues.json' with {type:'json'}
import outline from '../research/outline/12.json' with {type:'json'}
import {start,shots,at,beat,bar,track,end,slots,cards,shotAt,captionAt,cutAt,land,clearing} from '../src/december/timing.ts'
import {duration,caption} from '../src/astra/cues.ts'
import {duration as guest,credit,cues as descriptions} from '../src/opus/cues.ts'
import sonnet from '../art/opus/sonnet.json' with {type:'json'}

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
test('Claude’s film fills 35 bars between the plane and the station',()=>{
  const i=shotAt(at.opus)
  assert.deepEqual(shots.slice(i-1,i+2).map(s=>s.id),['claude','opus','pretraining'])
  assert.equal(shots[i].option,shots[i-1].option)
  assert.equal(shots[i].bars,sonnet.bars)
  assert.equal(Math.round(at.opus*48000),10137600)
  assert.equal(Math.round(at.pretraining*48000)-10137600,sonnet.duration*48000)
  assert.equal(guest,sonnet.duration)
  assert.equal(cards.opus.lines.join(' ').replaceAll('*',''),credit)
  assert.equal(shots.at(-1).id,slots[0].after)
})
test('the picture cuts on the frame at both ends of Claude’s film',()=>{
  const frame=1/60
  for(const [cut,before,after] of [[at.opus,'chapter','opus'],[at.pretraining,'opus','chapter']]){
    // A Sources link counts from the beginning of the year, with or without
    // the rewind. Neither route may miss the cut by a rounding error.
    for(const lead of [0,32]){
      const seek=t=>land(start+t+lead-lead-start)
      assert.equal(cutAt(seek(cut-frame)),before)
      assert.equal(cutAt(seek(cut)),after)
      assert.equal(cutAt(seek(cut+frame)),after)
    }
    for(const slip of [-2e-5,0,2e-5])assert.equal(land(cut+slip),cut)
    assert.notEqual(land(cut-frame),cut)
    assert.equal(captionAt(cut-frame)+1,captionAt(cut))
    assert.equal(track[captionAt(cut)].start,cut)
  }
  assert.equal(cutAt(at.astra-frame),'opening')
  assert.equal(cutAt(at.astra),'astra')
  assert.equal(cutAt(at.scanner),'chapter')
  // The station is on its way by the cut, and alone a fifth of a second on.
  assert.equal(clearing(at.pretraining-frame),0)
  assert.ok(clearing(at.pretraining)<.95&&clearing(at.pretraining)>.9)
  assert.equal(clearing(at.pretraining+.2+frame),0)
})
test('Claude’s descriptions stay inside its film and start on the cut',()=>{
  assert.equal(descriptions[0][0],0)
  assert.ok(descriptions[0][1].includes(credit))
  for(const [i,[t,line]] of descriptions.entries()){
    assert.ok(line.length>20)
    assert.ok(t<guest&&t>(descriptions[i-1]?.[0]??-1))
  }
})
test('every December painting ships in both formats the site serves',()=>{
  for(const name of paintings)for(const ext of ['webp','avif']){
    assert.ok(statSync('public/december/'+name+'.'+ext).size>1000,name+'.'+ext)
  }
})
