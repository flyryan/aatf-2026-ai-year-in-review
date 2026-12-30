import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {paintings,latest} from '../src/december/media.ts'
import test from 'node:test'
import {served} from '../tools/film-files.mjs'
import {filmType} from '../worker/paths.mjs'
import sheet from '../art/december/cues.json' with {type:'json'}
import outline from '../research/outline/12.json' with {type:'json'}
import {start,poem,shots,at,beat,bar,track,end,slots,cards,shotAt,captionAt,cutAt,land,clearing} from '../src/december/timing.ts'
import {duration,caption} from '../src/astra/cues.ts'
import {duration as guest,credit,cues as descriptions} from '../src/opus/cues.ts'
import sonnet from '../art/opus/sonnet.json' with {type:'json'}

test('December shots, caption holds and Sources share one musical clock',()=>{
  assert.equal(start,sheet.start)
  // The outline counts in whole seconds, the cue sheet in bars.
  assert.equal(Math.round(end),outline.seconds)
  assert.ok(Math.abs(sheet.bars*bar-end)<1e-9)
  const script=[outline,...outline.beats].filter(s=>s.film).map(s=>s.film)
  // A story without a shot of its own starts `within` seconds into the one before it.
  const own=script.filter(s=>!s.within),inside=i=>script.slice(script.indexOf(own[i])+1,script.indexOf(own[i+1])<0?undefined:script.indexOf(own[i+1]))
  assert.deepEqual(own.map(s=>s.option),shots.map(s=>s.option))
  for(const i of own.keys())for(const s of inside(i))assert.ok(track.some(c=>c.id===shots[i].id&&Math.abs(c.start-shots[i].start-s.within)<1e-6),'headline at '+s.within)
  let bars=0,time=0
  for(const [i,shot] of shots.entries()){
    assert.equal(shotAt(shot.start),i)
    assert.equal(shot.bar,bars)
    assert.equal(Math.round(shot.start*48000),bars*Math.round(bar*48000))
    assert.equal(Math.round(shot.start),time)
    assert.equal(shotAt(shot.start+shot.hold),i)
    assert.ok(cards[shot.id].lines.length&&cards[shot.id].action)
    bars+=shot.bars
    time+=[own[i],...inside(i)].reduce((n,s)=>n+s.seconds,0)
  }
  assert.equal(bars,sheet.bars)
  assert.equal(time,Math.round(end))
  for(const [i,{id,start,still}] of track.entries()){
    // The headline goes by the clock, so without motion a scene may show one
    // picture for all its headlines. It never shows that of another scene.
    assert.equal(track[captionAt(still)].id,id)
    assert.equal(captionAt(start),i)
    assert.ok((track[i+1]?.start??end)-start>=8*beat-1e-9)
  }
})
test('a scene can hand its headline over twice, and each has a still of its own',()=>{
  const lines=track.filter(s=>s.id==='thousands')
  assert.deepEqual(lines.map(s=>+(s.start-at.thousands).toFixed(3)),[0,3.2,6.8])
  assert.deepEqual(lines.map(s=>+(s.still-at.thousands).toFixed(3)),[2.55,6.3,8.6])
  assert.match(lines[0].card.lines.join(' '),/five agents by hand/)
  assert.match(lines[2].card.lines.join(' '),/under 3%/)
  // Nothing of the next headline hangs on to the one before.
  for(const {card} of track)assert.ok(!('follow' in card)&&!('still' in card))
  assert.equal(shots.at(-1).id,'slowdown')
})
test('the 36-bar Astra print leads directly into the scanner',()=>{
  assert.equal(cards.astra.lines.join(' ').replaceAll('*',''),caption)
  assert.ok(Math.abs(at.scanner-at.astra-duration)<1e-8)
})
test('Claude’s film fills 35 bars between the plane and the station, after one bar to read',()=>{
  const i=shotAt(at.opus)
  assert.deepEqual(shots.slice(i-1,i+2).map(s=>s.id),['claude','opus','pretraining'])
  assert.equal(shots[i].option,shots[i-1].option)
  assert.equal(shots[i].bars,sonnet.bars+1)
  assert.equal(sonnet.prelude,bar)
  assert.equal(Math.round(at.opus*48000),10598400)
  assert.equal(Math.round(poem*48000)-10598400,76800)
  assert.equal(Math.round(at.pretraining*48000)-Math.round(poem*48000),sonnet.duration*48000)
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
  assert.equal(poem+descriptions[0][0],at.opus)
  assert.ok(descriptions[0][1].includes(credit))
  for(const [i,[t,line]] of descriptions.entries()){
    assert.ok(line.length>20)
    assert.ok(t<guest&&t>(descriptions[i-1]?.[0]??-2))
  }
})
test('every December painting ships in both formats the site serves',()=>{
  for(const name of [...paintings.map(n=>'december/'+n),...latest])for(const ext of ['webp','avif']){
    assert.ok(statSync('public/'+name+'.'+ext).size>1000,name+'.'+ext)
    // The server knows one folder, so the release puts them all in there.
    assert.equal(filmType(served(name+'.'+ext)),'image/'+ext)
  }
})
