import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,statSync} from 'node:fs'
import test from 'node:test'
import {picture} from '../tools/november-audio/cues.mjs'
import {presentation,deskInserts,cityInsert,linkInsert} from '../src/november/timing.ts'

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
  // The 48-second rewind replaces the opening 16 seconds on a packet
  // boundary. Count the payload once and keep both headers as margin.
  const {packets}=JSON.parse(execFileSync('ffprobe',['-v','error','-read_intervals','%17',
    '-show_entries','packet=pts,size','-of','json',player]))
  const skipped=packets.filter(p=>p.pts>=0 && p.pts<16*48000)
  assert.equal(skipped.length,16*48000/1024)
  const kept=data.length-skipped.reduce((n,p)=>n+Number(p.size),0)
  assert.ok(kept+statSync('public/previously/intro.m4a').size<25*1024**2)
})

const whole=decode(player,start-2,duration+2)
const month=whole.subarray(frame(2))
const {work,crossing,flight,link,stage}=picture()

test('The pickup, river and spire keep moving in stereo and on one speaker',()=>{
  for(let i=0;i<shots.length;i++) {
    const section=slice(month,shots[i].start,shots[i+1]?.start??duration)
    assert.ok(level(section)>-31,shots[i].id)
    assert.ok(level(section,true)>level(section)-4.6,shots[i].id)
  }
  // The last chord decays under the solo. The quieter measures still
  // carry through the glint and the entrance of the full orchestra.
  const chord=times.unforced-cityInsert.seconds
  for(const [a,b,floor] of [[-2,1,-31],[times.riemann-1,times.riemann+1,-33],
    [chord-.9,chord+1,-20],[chord+1,times.unforced+1,-25.5],[duration-.5,duration,-23]]) {
    for(let t=a;t+.05<=b+1e-6;t+=.05) {
      assert.ok(level(slice(whole,t+2,t+2.05))>floor,'Dip at '+t)
    }
  }
  assert.ok(Math.max(Math.abs(month.at(-1)),Math.abs(month.at(-2)))<.004)
})

test('The same rain rises under the bell, holds through the arch and softens behind glass',()=>{
  const bell=presentation(crossing.bell)
  assert.equal(times.riemann-bell,2.5)
  const lead=decode('art/november/foley/rain-lead.flac',0,2.9)
  const opening=decode('art/riemann/foley/rain.flac',0,5.5)
  assert.ok(correlation(slice(lead,2.6,2.8),slice(opening,.1,.3))>.999)
  const rain=new Float32Array(frame(8))
  rain.set(opening,frame(2.5))
  rain.set(lead)
  // Project 100 ms of the mix onto the recorded patter. First
  // differences suppress the orchestra. The open-air filters delay
  // the high frequencies by one sample at this analysis rate.
  function strength(t) {
    let energy=0,matched=0
    for(let i=frame(t);i<frame(t+.1)-channels;i++) {
      const k=frame(bell)+i+channels
      const drop=rain[i+channels]-rain[i]
      energy+=drop*drop
      matched+=drop*(month[k+channels]-month[k])
    }
    return matched/energy
  }
  const outside=strength(3)
  assert.ok(outside>1 && strength(.4)>.4*outside && strength(1)>outside)
  // A second attack at the original edit would either leave a gap
  // or double the level before the standalone fade completes.
  for(let i=21;i<=29;i++) {
    const ratio=strength(i/10)/outside
    assert.ok(ratio>.7 && ratio<1.3,'Rain at '+(bell+i/10))
  }
  assert.ok(strength(6.3)>.7*outside && strength(6.9)>.3*outside && strength(7.6)<.15*outside)
})

test('Tao, the room decay, the chirp and the rest of Tomorrow retain their approved timing',()=>{
  assert.equal(times.unforced-times.riemann,rh.duration+cityInsert.seconds)
  const approved=decode('public/riemann/score.m4a',0,rh.duration)
  const scene=slice(month,times.riemann,times.riemann+rh.duration)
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

// Use fast attacks to hear the moving sounds over the sustained strings.
function balance(track) {
  let left=0,right=0
  for(let i=2;i<track.length;i+=2) {
    left+=(track[i]-track[i-2])**2
    right+=(track[i+1]-track[i-1])**2
  }
  return Math.log(right/left)
}

test('Physical contacts land on their frames in the shipped AAC',()=>{
  const events=[work.flip[1],...work.boot,...work.chase,work.grasp,...work.examples,work.match,
    ...work.plans,work.fold,work.accept,
    crossing.hydrogen,crossing.unlatch,crossing.stamp,crossing.land,crossing.neon,
    crossing.bell,flight.ruler,...flight.doubles,crossing.reseat,
    flight.needle,...flight.aim,flight.select,flight.strength,
    flight.strike,flight.bank,...flight.pizzas,flight.tray[1]]
  for(const t of events.map(presentation)) {
    const dt=strongestEdge(slice(month,t-.069,t+.069)).offset-.069
    assert.ok(Math.abs(dt)<1/60,'Contact at '+t+' offset by '+dt)
  }
  // These field recordings include the rebound. The second impact
  // can be louder than the initial one, particularly inside the cup.
  const rebounds=[work.landing,crossing.fracture,flight.cup,...flight.months,...flight.droplets]
  for(const t of rebounds.map(presentation)) {
    const first=strongestEdge(slice(month,t-.016,t+.016)).peak
    const both=strongestEdge(slice(month,t-.069,t+.069)).peak
    assert.ok(first>.06 && first>.43*both,'Missing first contact at '+t)
  }
})

test('The hand hovers over the stop button twice without a switch click',()=>{
  const t=presentation(flight.select)
  const click=strongestEdge(slice(month,t-.05,t+.05)).peak
  assert.ok(click>.25)
  const pause=[work.pen[1]+1,stage.shots.grasp-.2]
  const wait=[flight.months[1]+.38,flight.tray[0]-.07]
  for(const [a,b] of [pause.map(presentation),wait.map(presentation)]) {
    assert.ok(strongestEdge(slice(month,a,b)).peak<.45*click,'Switch at '+a)
  }
})

test('Eight cartons land on alternate stacks after the open pizza box',()=>{
  const [open,...cartons]=flight.pizzas.map(presentation)
  assert.equal(cartons.length,8)
  const stereo=cartons.map((t,i)=>{
    assert.ok(Math.abs(t-open-(i+1)*.4)<1e-6)
    return balance(slice(month,t-.008,t+.013))
  })
  const positions=flight.order.slice(1)
  assert.deepEqual(positions.map(Math.sign),[-1,1,-1,1,-1,1,-1,1])
  assert.ok(correlation(positions,stereo)>.72)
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

function hears(t,key) {
  const before=note(slice(month,t-.17,t-.02),key)
  const after=note(slice(month,t+.02,t+.17),key)
  assert.ok(after>-36 && after>before+5,'Expected MIDI note '+key+' at '+t)
}

test('The hall rings through the horn answer before the strings carry it to the spire',()=>{
  const t=times.riemann+rh.duration
  assert.equal(cityInsert.start,278)
  assert.equal(cityInsert.seconds,4)
  assert.equal(t+cityInsert.seconds,times.unforced)
  // Leave the first beat room to decay. The horn and the answering
  // string octaves descend to E, then climb to C# over A major.
  const last=level(slice(month,t-.5,t))
  const horn=level(slice(month,t+.5,t+1))
  const quiet=level(slice(month,t+1.5,t+3.5))
  assert.ok(Math.abs(last-horn)<1.6 && horn-quiet>2 && horn-quiet<5.5)
  for(const [dt,key] of [[.8,59],[1.6,68],[2,66],[2.6,76],[3.2,66],[3.6,68],[4.6,73]]) {
    assert.ok(note(slice(month,t+dt,t+dt+.2),key)>-35,'Melody at '+(t+dt))
  }
})

test('Both desks and the link stay on the incoming bow without a dip at either edit',()=>{
  const inserts=[...deskInserts,linkInsert]
  assert.deepEqual(inserts.map(({start,seconds})=>[start,seconds]),[[64,8],[297.5,8],[333.6,8]])
  for(const {start,seconds} of inserts) {
    for(const edge of [start,start+seconds]) {
      const rms=Array.from({length:16},(_,i)=>{
        const a=edge-.4+.05*i
        return level(slice(month,a,a+.05))
      })
      assert.ok(Math.min(...rms)>-31 && Math.max(...rms)-Math.min(...rms)<6,'Seam at '+edge)
    }
  }
})

test('The desk holds both phrases and keeps the latch, chip and phone in time',()=>{
  assert.equal(presentation(crossing.unlatch),72.5)
  assert.equal(presentation(crossing.reseat),306.1)
  assert.equal(presentation(crossing.glint),307.6)
  const [manifest,phone]=deskInserts.map(p=>p.start)
  for(const [dt,key] of [[.6,83],[2.04,86],[3.55,76]]) hears(manifest+dt,key)
  for(const [dt,key] of [[1.6,76],[4.6,73]]) hears(phone+dt,key)
  const paper=strongestEdge(slice(month,manifest+1.99,manifest+2.09))
  assert.ok(Math.abs(paper.offset-.05)<1/60 && paper.peak>.1)
  for(const t of [phone+.8,phone+5.83]) {
    const {offset,peak}=strongestEdge(slice(month,t-.069,t+.069))
    assert.ok(Math.abs(offset-.069)<1/60 && peak>.15,'Handset at '+t)
  }
})

test('The pencil traces the route once at 66.97',()=>{
  const take=decode('art/july/foley/graphite.flac',.67,.75)
  // Match the middle of the pencil stroke at its printed speed. At
  // 24 kHz the filter delays the scratch by one sample.
  const pencil=i=>{
    const pos=i*.93, k=Math.floor(pos)
    return take[2*k]+(pos-k)*(take[2*k+2]-take[2*k])
  }
  const edges=fn=>Float32Array.from({length:.35*rate},(_,j)=>{
    const i=.2*rate+j
    return fn(i+1)-fn(i)
  })
  const trace=at=>edges(i=>month[frame(at)+2*(i+1)]+month[frame(at)+2*(i+1)+1])
  assert.ok(correlation(edges(pencil),trace(66.97))>.25)
  assert.ok(Math.abs(correlation(edges(pencil),trace(70.19)))<.1)
})

test('The clamps and rail move once, after the evidence on each desk',()=>{
  // The mechanism starts on the outgoing side of each musical edit.
  // Mapping its start through presentation() would play it eight seconds early.
  const [first,second]=deskInserts
  assert.equal(presentation(crossing.unlatch)-.98,71.52)
  const lowerAt=crossing.lowerAt+(second.start+second.seconds-second.at)
  assert.equal(lowerAt,304.73)
  // Listen for repeated motor noise across the two sides of the edit.
  // The bow continues through both. Differences isolate the faster sounds.
  const movement=at=>{
    const x=slice(month,at-.13,at+.1)
    return x.subarray(channels).map((sample,i)=>sample-x[i])
  }
  for(const {start,seconds} of [first,second]) {
    assert.ok(correlation(movement(start),movement(start+seconds))<.78,'Repeated plate at '+start)
  }
  for(const old of [304.8,306.5]) {
    assert.ok(strongestEdge(slice(month,old-.06,old+.06)).peak<.14,'Old click at '+old)
  }
})

test('Light runs across twelve virtual inputs before either of Ben’s switches clicks',()=>{
  const {start,seconds}=linkInsert
  assert.equal(start,presentation(stage.shots.link))
  assert.equal(start+seconds+1,presentation(flight.aim[0]))
  const marks=[link.glint,link.device,link.signal,link.split,link.arrive,...link.lamps,...link.pair]
  const keys=[81,74,71,74,81,74,79,83,81,79,78,74,76,78,81,86,88,81,78]
  assert.equal(link.lamps.length,12)
  assert.equal(marks.length,keys.length)
  for(const [i,dt] of marks.entries()) {
    assert.ok(Math.abs(dt-(.2+i*.4))<1e-6)
    hears(start+dt,keys[i])
  }
  // Compare the stereo balance of the picked attacks with the positions
  // of the lights. Ignore the sustained bass under the two banks.
  const stereo=link.lamps.map(dt=>balance(slice(month,start+dt+.004,start+dt+.069)))
  assert.ok(correlation(link.x,stereo)>.4)
  const virtual=strongestEdge(slice(month,start,start+seconds))
  const first=presentation(flight.aim[0])
  assert.ok(virtual.peak<.6*strongestEdge(slice(month,first-.03,first+.03)).peak)
})

test('The haiku, star and four lit grooves sound their written pitches',()=>{
  for(const [events,keys] of [
    [work.speaker,[79,81,86]],
    [flight.haiku,[79,81,86]],
    [[...flight.dips,flight.together],[81,83,86]],
    [flight.grooves,[74,78,83,86]]
  ]) {
    assert.equal(events.length,keys.length)
    for(const [i,t] of events.map(presentation).entries()) hears(t,keys[i])
  }
})

test('Both computer requests play the same A under the moving needle',()=>{
  for(const t of flight.requests.map(presentation)) {
    const before=note(slice(month,t-.145,t-.035),57)
    const after=note(slice(month,t+.012,t+.122),57)
    assert.ok(after>-34 && after>before+5,'Expected the circuit board pulse at '+t)
  }
})
