import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,statSync} from 'node:fs'
import test from 'node:test'
import {picture} from '../tools/november-audio/cues.mjs'

const json=file=>JSON.parse(readFileSync(file,'utf8'))
const player='public/november/review.m4a'
const {start,duration,shots}=json('art/november/cues.json')
const times=Object.fromEntries(shots.map(s=>[s.id,s.start]))
const rh=json('art/riemann/edit.json')
const rate=24000, channels=2
const frame=t=>Math.round(t*rate)*channels
const slice=(track,a,b)=>track.subarray(frame(a),frame(b))

// Seek to an earlier packet, then decode through the requested sample.
// In particular, never seek to packet zero and discard the priming edit.
function decode(file,a,seconds) {
  const offset=Math.max(0,a-2),bytes=frame(seconds)*4
  const seek=offset?['-ss',String(offset)]:[]
  const data=execFileSync('ffmpeg',['-nostdin','-v','error',...seek,'-i',file,
    '-ss',String(a-offset),'-t',String(seconds),'-ar',String(rate),'-ac','2','-f','f32le','-'],
    {maxBuffer:bytes+4096})
  assert.equal(data.length,bytes,file)
  return new Float32Array(data.buffer,data.byteOffset,bytes/4)
}

function level(x,mono=false) {
  let sum=0
  for(let i=0;i<x.length;i+=2) {
    const l=x[i],r=x[i+1]
    sum+=mono ? .5*(l+r)**2 : l*l+r*r
  }
  return 10*Math.log10(sum/x.length+1e-16)
}

function correlation(x,y) {
  assert.equal(x.length,y.length)
  let xx=0,yy=0,xy=0
  for(let i=0;i<x.length;i++) {
    xx+=x[i]*x[i];yy+=y[i]*y[i];xy+=x[i]*y[i]
  }
  return xy/Math.sqrt(xx*yy)
}

test('November ships one fast-start stereo track with the Riemann credit and room for Previously',()=>{
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',player]))
  const [audio]=info.streams
  assert.equal(info.streams.length,1)
  assert.equal(audio.codec_name,'aac')
  assert.equal(audio.profile,'LC')
  assert.equal(audio.channels,channels)
  assert.equal(audio.time_base,'1/48000')
  assert.equal(Number(audio.start_time),0)
  assert.equal(Number(audio.duration_ts),(start+duration)*48000)
  assert.equal(info.format.tags.comment,readFileSync('art/riemann/credit.txt','utf8').trim())
  const data=readFileSync(player)
  assert.ok(data.indexOf('moov')>0 && data.indexOf('moov')<data.indexOf('mdat'))
  assert.ok(data.length+statSync('public/previously/intro.m4a').size<25*1024**2)
})

const whole=decode(player,start-2,duration+2)
const month=whole.subarray(frame(2))
const {work,crossing,flight}=picture()

test('The pickup, river and spire keep moving in stereo and on one speaker',()=>{
  for(let i=0;i<shots.length;i++) {
    const section=slice(month,shots[i].start,shots[i+1]?.start??duration)
    assert.ok(level(section)>-31,shots[i].id)
    assert.ok(level(section,true)>level(section)-4.6,shots[i].id)
  }
  // The choir holds from beat two of Tomorrow's final bar until the
  // next downbeat. A restart here used to lose 8 dB before the vortex.
  for(const [a,b,floor] of [[-2,1,-31],[times.riemann-1,times.riemann+1,-33],
    [times.unforced-.9,times.unforced+.35,-21],[duration-.5,duration,-23]]) {
    for(let t=a;t+.05<=b+1e-6;t+=.05) {
      assert.ok(level(slice(whole,t+2,t+2.05))>floor,'Dip at '+t)
    }
  }
  assert.ok(Math.max(Math.abs(month.at(-1)),Math.abs(month.at(-2)))<.004)
})

test('Tao, the room decay, the chirp and the rest of Tomorrow retain their approved timing',()=>{
  assert.equal(times.unforced-times.riemann,rh.duration)
  const approved=decode('public/riemann/score.m4a',0,rh.duration)
  const scene=slice(month,times.riemann,times.unforced)
  for(let i=1;i<rh.duration-1;i++) {
    const got=slice(scene,i,i+1),ref=slice(approved,i,i+1)
    if(level(ref)<-70) assert.ok(level(got)<-68,'Room at '+i)
    else assert.ok(correlation(got,ref)>.975,'Riemann at '+i)
  }
  const {numberphile,later,post}=rh.cuts
  const {frames,fps}=json('art/riemann/numberphile.json')
  const interview=track=>slice(track,numberphile,numberphile+frames/fps)
  assert.ok(correlation(interview(scene),interview(approved))>.99)
  const tail=level(slice(scene,later-.35,later))
  assert.ok(tail>-68 && tail<-60)
  assert.ok(level(slice(scene,post-.3,post))<-97)
  const chirp=decode('art/riemann/foley/tweet.flac',0,.524)
  assert.ok(correlation(slice(scene,post+.028,post+.552),chirp)>.995)
  assert.ok(level(slice(scene,post+.56,post+2))<-90)
})

function strongestEdge(track) {
  let hit=0,best=0
  for(let i=2;i<track.length;i++) {
    const edge=Math.abs(track[i]-track[i-2])
    if(edge>best) {hit=i;best=edge}
  }
  return {offset:Math.floor(hit/channels)/rate,peak:best}
}

test('Physical contacts land on their frames in the shipped AAC',()=>{
  const events=[work.flip[1],...work.boot,...work.chase,work.grasp,...work.examples,work.match,
    ...work.plans,work.fold,work.accept,
    crossing.hydrogen,crossing.unlatch,crossing.stamp,crossing.land,crossing.neon,
    crossing.bell,flight.ruler,...flight.doubles,crossing.reseat,
    flight.needle,...flight.aim,flight.select,flight.strength,
    flight.strike,flight.bank,...flight.pizzas,flight.tray[1]]
  for(const t of events) {
    const dt=strongestEdge(slice(month,t-.069,t+.069)).offset-.069
    assert.ok(Math.abs(dt)<1/60,'Contact at '+t+' offset by '+dt)
  }
  // These field recordings include the rebound. The second impact
  // can be louder than the initial one, particularly inside the cup.
  for(const t of [work.landing,crossing.fracture,flight.cup,...flight.months,...flight.droplets]) {
    const first=strongestEdge(slice(month,t-.016,t+.016)).peak
    const both=strongestEdge(slice(month,t-.069,t+.069)).peak
    assert.ok(first>.06 && first>.43*both,'Missing first contact at '+t)
  }
})

test('The hand hovers over the stop button twice without a switch click',()=>{
  const t=flight.select
  const click=strongestEdge(slice(month,t-.05,t+.05)).peak
  assert.ok(click>.25)
  for(const [a,b] of [[work.pen[1]+1,times.grasp-.2],[flight.months[1]+.38,flight.tray[0]-.07]]) {
    assert.ok(strongestEdge(slice(month,a,b)).peak<.45*click,'Switch at '+a)
  }
})

// Look for the note independent of the level of the continuing strings.
// Allow slight differences in tuning and flutter from the pickup.
function note(track,key) {
  const omega=2*Math.PI*(440*2**((key-69)/12))/rate
  let loudest=0
  for(const tuning of [.992,.996,1,1.004,1.008]) {
    let real=0,imag=0
    for(let i=0;i<track.length;i+=2) {
      const x=(track[i]+track[i+1])/2
      const phase=i/2*omega*tuning
      real+=Math.cos(phase)*x
      imag+=Math.sin(phase)*x
    }
    loudest=Math.max(loudest,4*Math.hypot(real,imag)/track.length)
  }
  return 20*Math.log10(loudest)
}

test('The haiku, star and four lit grooves sound their written pitches',()=>{
  for(const [events,keys] of [
    [work.speaker,[79,81,86]],
    [flight.haiku,[79,81,86]],
    [[...flight.dips,flight.together],[81,83,86]],
    [flight.grooves,[74,78,83,86]]
  ]) {
    assert.equal(events.length,keys.length)
    for(const [i,t] of events.entries()) {
      const before=note(slice(month,t-.17,t-.02),keys[i])
      const after=note(slice(month,t+.02,t+.17),keys[i])
      assert.ok(after>-36 && after>before+5,'Expected MIDI note '+keys[i]+' at '+t)
    }
  }
})

test('Both computer requests play the same A under the moving needle',()=>{
  for(const t of flight.requests) {
    const before=note(slice(month,t-.145,t-.035),57)
    const after=note(slice(month,t+.012,t+.122),57)
    assert.ok(after>-34 && after>before+5,'Expected the circuit board pulse at '+t)
  }
})
