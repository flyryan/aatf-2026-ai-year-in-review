import assert from 'node:assert/strict'
import test from 'node:test'
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {at,end,length,start} from '../src/december/timing.ts'
import {duration} from '../src/astra/cues.ts'
import {decode,level,slice} from './lib/audio.mjs'

const guide=JSON.parse(execFileSync(process.execPath,['--experimental-strip-types','tools/december-audio/cues.mjs']))
const near=(a,b)=>assert.ok(Math.abs(a-b)<.000001,a+' ≠ '+b)

test('the recording desk takes its cues from physical contact and distance',()=>{
  // The band played straight through. Its clock leaves out Claude's film and
  // the scenes and the bars of train that were let into the finished print.
  const pauses=[['opus','pretraining'],['locks','edit'],['vote','metr']].map(([a,b])=>[at[a],at[b]-at[a]])
  const ride=end-at.slowdown-9.6
  const pause=pauses.reduce((n,[,gap])=>n+gap,0)+ride,skipped=['opus','locks','vote']
  assert.deepEqual(Object.keys(guide.at),Object.keys(at).filter(id=>!skipped.includes(id)))
  for(const [id,t] of Object.entries(guide.at))near(t,at[id]-pauses.reduce((n,[from,gap])=>n+(at[id]>from?gap:0),0))
  near(guide.at.pretraining,at.opus-pauses[1][1])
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

test('the last three scenes give the sound their own times',()=>{
  const {metr,thousands,slowdown}=guide,shot={metr:11.2,thousands:11.2,slowdown:9.6}
  // Whoever moves one of these has to print Late and the mix again.
  assert.deepEqual([metr.run,metr.lamp,metr.bar,metr.halt,metr.rise],[1.6,2.4,2.8,8,10])
  assert.equal(new Set(metr.white.map(([t])=>t)).size,100)
  assert.ok(metr.white[0][0]>metr.halt+.35&&metr.white.at(-1)[0]<=metr.rise)
  assert.ok(metr.stopped.length>=15&&metr.stopped.every(([t])=>t>metr.bar&&t<5))
  assert.deepEqual(metr.desk.map(d=>+d.in.toFixed(2)),[6.21,6.81])
  for(const {speed} of metr.desk)assert.ok(speed.at(-1)<.05)
  for(const list of [metr.stopped,metr.leaps,metr.clicks,metr.stairs])for(const [t,x] of list)
    assert.ok(t>=metr.run&&t<=metr.halt&&Math.abs(x)<2)
  assert.deepEqual(thousands.touches.slice(0,5).map(([t])=>t),[.4,1.2,1.8,2.4,2.8])
  assert.deepEqual(thousands.stops,[1.35,2.1,2.65,3.15,3.6])
  assert.ok([...thousands.answers,...thousands.white,...thousands.waves].every(t=>t<shot.thousands))
  // Bar lines first, then every beat, on through the cut into the ending.
  for(const t of [0,1.6,3.2,...Array.from({length:19},(_,i)=>4.8+.4*i)])
    assert.ok(slowdown.clacks.some(c=>Math.abs(c-t)<.002),'clack '+t)
  assert.ok(slowdown.lamps.length>=6&&slowdown.lamps.every(t=>slowdown.clacks.includes(t)))
})

test('the sound in the film was printed for the pictures as they are now',()=>{
  // It says which event moved. Print late.py and the mix again, don't edit the file.
  const heard=JSON.parse(readFileSync('art/december/heard.json','utf8'))
  const flat=v=>[v].flat().map(e=>Array.isArray(e)?e[0]:e?.in??e)
  for(const [scene,events] of Object.entries(heard))for(const [name,then] of Object.entries(events)){
    // The train keeps on rolling longer than the print this file belongs to.
    const was=flat(then),longer=scene==='slowdown'&&['clacks','lamps'].includes(name)
    const now=flat(guide[scene][name]).slice(0,longer?was.length:undefined)
    assert.equal(now.length,was.length,scene+' '+name)
    now.forEach((t,i)=>assert.ok(Math.abs(t-was[i])<.005,scene+' '+name+' '+was[i]+' → '+t))
  }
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

test('one orchestra plays through the cut from November',()=>{
  // November's own file fades at the cut, so the film's level is measured here.
  // Two orchestras a fifth of a second apart left holes three seconds later.
  const crossing=decode('public/december/review.m4a',start-1,9)
  for(let t=.5;t<8.9;t+=.05)assert.ok(level(slice(crossing,t,t+.05))>-20,'a hole '+(t-1).toFixed(2)+' s after the cut')
})
