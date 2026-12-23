import assert from 'node:assert/strict'
import test from 'node:test'
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {at,end,length} from '../src/december/timing.ts'
import {duration} from '../src/astra/cues.ts'

const guide=JSON.parse(execFileSync(process.execPath,['--experimental-strip-types','tools/december-audio/cues.mjs']))
const near=(a,b)=>assert.ok(Math.abs(a-b)<.000001,a+' ≠ '+b)

test('the recording desk takes its cues from physical contact and distance',()=>{
  // The band played straight through. Its clock leaves out Claude's film.
  const pause=at.pretraining-at.opus
  assert.deepEqual(Object.keys(guide.at),Object.keys(at).filter(id=>id!=='opus'))
  for(const [id,t] of Object.entries(guide.at))near(t,at[id]-(at[id]>at.opus?pause:0))
  near(guide.at.pretraining,at.opus)
  near(guide.end,end-pause)
  near(at.scanner-at.astra,duration)
  assert.equal(guide.travel[guide.hz].store.grip,1)
  assert.equal(guide.travel[4.5*guide.hz].seek.grip,1)
  assert.ok(guide.travel[5.5*guide.hz].seek.grip<.3)
  assert.equal(guide.feet.length,44)
  assert.ok(guide.feet[0][0]>1.2&&guide.feet.at(-1)[0]<guide.flash)
  assert.equal(guide.dressed.length,8)
  assert.equal(guide.satellite.length,6)
  assert.equal(guide.vanes.length,91)
  assert.equal(guide.windows.length,43)
  assert.ok(guide.landings.length>15&&guide.landings[0][0]>2.43)
  assert.equal(guide.chips.length,17)
  assert.equal(guide.pulls.length,2)
  assert.equal(guide.questions.length,3)
  assert.equal(guide.dropped.length,6)
  assert.deepEqual(guide.flips,[3.2,6.4])
  assert.equal(guide.points.length,34)
  assert.ok(guide.points.at(-1)<guide.rise[0]&&guide.rise[1]<guide.arches[0])
  assert.equal(guide.answers.length,100)
  assert.equal(guide.creases.length,4)
  assert.ok(guide.down<guide.halted&&guide.halted<guide.days[0])
  assert.equal(guide.days.length,14)
  assert.ok(guide.days.at(-1)<guide.up)
  near(guide.scan[guide.hz*2],0)
  near(guide.scan[guide.hz*6],5.32)
  const [low,high]=guide.film.map(s=>s[guide.hz*6]-s[guide.hz*5])
  near(high/low,1.3)
})

test('December carries the November recording, both performance credits and an exact 48 kHz clock',()=>{
  const report=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries',
    'stream=codec_name,duration_ts,sample_rate,channels,time_base:format_tags=comment','-of','json',
    'public/december/review.m4a']))
  const [track]=report.streams
  assert.equal(track.channels,2)
  assert.equal(track.sample_rate,'48000')
  assert.equal(track.codec_name,'aac')
  assert.equal(track.time_base,'1/48000')
  assert.equal(track.duration_ts,length*48000)
  for(const name of ['astra','riemann','opus']){
    if(name==='opus'&&!existsSync('art/opus/credit.txt'))continue
    const credit=readFileSync('art/'+name+'/credit.txt','utf8').trim()
    assert.ok(report.format.tags.comment.includes(credit))
  }
  function samples(month,from,seconds){
    return execFileSync('ffmpeg',['-v','error','-ss',String(from),'-i','public/'+month+'/review.m4a',
      '-t',String(seconds),'-f','s16le','-'])
  }
  for(const t of [3,758,1250,length-end-1.2]){
    assert.equal(Buffer.compare(samples('november',t,.8),samples('december',t,.8)),0)
  }
})
