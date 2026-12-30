import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,statSync} from 'node:fs'
import test from 'node:test'
import {picture} from '../tools/november-audio/cues.mjs'
import {presentation,deskInserts,cityInsert,linkInsert} from '../src/november/timing.ts'
import {rate,channels,frame,slice,decode,level,correlation,strongestEdge,edges,balance,note,band,bandLevel,onset} from './lib/audio.mjs'

const json=file=>JSON.parse(readFileSync(file,'utf8'))
const player='public/november/review.m4a'
const {start,duration,shots}=json('art/november/cues.json')
const times=Object.fromEntries(shots.map(s=>[s.id,s.start]))
const rh=json('art/riemann/edit.json')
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
  // carry through the glint and the entrance of the full orchestra. The last
  // 53 ms are the fade of this file. The film goes on in December's.
  const chord=times.unforced-cityInsert.seconds
  for(const [a,b,floor] of [[-2,1,-31],[times.riemann-1,times.riemann+1,-33],
    [chord-.9,chord+1,-20],[chord+1,times.unforced+1,-25.5],[duration-.5,duration-.05,-23]]) {
    for(let t=a;t+.05<=b+1e-6;t+=.05) {
      assert.ok(level(slice(whole,t+2,t+2.05))>floor,'Dip at '+t)
    }
  }
  assert.ok(Math.max(Math.abs(month.at(-1)),Math.abs(month.at(-2)))<.004)
})

test('Rain rises under the bell, opens out by the river and stays behind the window',()=>{
  const bell=presentation(crossing.bell)
  assert.equal(times.riemann-bell,2.5)
  const lead=decode('art/november/foley/rain-lead.flac',0,2.9)
  // Project 100 ms of the mix onto the recorded patter. First
  // differences suppress the orchestra. The open-air filters delay
  // the high frequencies by one sample at this analysis rate.
  function strength(t) {
    let energy=0,matched=0
    for(let i=frame(t);i<frame(t+.1)-channels;i++) {
      const k=frame(bell)+i+channels
      const drop=lead[i+channels]-lead[i]
      energy+=drop*drop
      matched+=drop*(month[k+channels]-month[k])
    }
    return matched/energy
  }
  assert.ok(strength(1)>1 && strength(.4)>.4*strength(1))
  // The top of the rain on the quay. The camera is at the window 4.6 s
  // after the cut, and inside at 5.2.
  const top=(a,b)=>bandLevel(month,times.riemann+a,times.riemann+b,5000,11000)
  assert.ok(top(.6,1.2)>top(-.4,0)+1.5,'The rain opens by the river')
  assert.ok(top(1,4)>top(4.8,5.15)+9.5,'The window shuts out the top of the rain')
})

test('Tao, the room decay, the chirp and the rest of Tomorrow retain their approved timing',()=>{
  assert.equal(times.unforced-times.riemann,rh.duration+cityInsert.seconds)
  const approved=decode('public/riemann/score.m4a',0,rh.duration)
  const scene=slice(month,times.riemann,times.riemann+rh.duration)
  for(let i=1;i<rh.duration-1;i++) {
    const got=slice(scene,i,i+1),ref=slice(approved,i,i+1)
    if(level(ref)<-70) assert.ok(level(got)<-68,'Room at '+i)
    // Both files are coded. Where they differ most, the noise is 11 dB below
    // the music, which gives .96. One packet late gives .35 at most.
    else assert.ok(correlation(got,ref)>.93,'Riemann at '+i)
  }
  const {numberphile,later,post}=rh.cuts
  const {frames,fps}=json('art/riemann/numberphile.json')
  const interview=track=>slice(track,numberphile,numberphile+frames/fps)
  assert.ok(correlation(interview(scene),interview(approved))>.99)
  const tail=level(slice(scene,later-.35,later))
  assert.ok(tail>-68 && tail<-60)
  assert.ok(level(slice(scene,post-.3,post))<-97)
  // The chirp's own file isn't in the public copy.
  if(existsSync('art/riemann/foley/tweet.flac')){
    const chirp=decode('art/riemann/foley/tweet.flac',0,.524)
    assert.ok(correlation(slice(scene,post+.028,post+.552),chirp)>.995)
  }
  assert.ok(level(slice(scene,post+.56,post+2))<-90)
})

test('Physical contacts land on their frames in the shipped AAC',()=>{
  const events=[...work.boot,...work.chase,work.grasp,work.match,
    ...work.plans,work.fold,work.accept,
    crossing.hydrogen,crossing.stamp,crossing.land,crossing.neon,
    crossing.bell,flight.ruler,crossing.reseat,
    flight.needle,...flight.aim,flight.select,flight.strength,
    flight.strike,flight.bank,flight.tray[1]]
  for(const t of events.map(presentation)) {
    const dt=strongestEdge(slice(month,t-.069,t+.069)).offset-.069
    assert.ok(Math.abs(dt)<1/60,'Contact at '+t+' offset by '+dt)
  }
  // The softer ones, each in the band where it stands out from the orchestra.
  for(const [what,at,range,least] of [
    ['The speaker is set down',[work.flip[1]],[1000,8000],4],
    // The robot lets the cylinder down .424 s into each of its five lifts.
    ['The cylinder settles',work.examples.map(t=>t+.424),[2500,6000],5],
    ['The nameplate comes loose',[crossing.unlatch],[100,1200],6],
    ['The scale doubles',flight.doubles,[1000,3000],5]
  ]) for(const t of at.map(presentation)) {
    const {offset,rise}=onset(month,t,range)
    assert.ok(Math.abs(offset)<1/60 && rise>least,what+' at '+t+': '+rise+' dB, offset by '+offset)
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

test('The pocket watch follows every hour with a fresh tick',()=>{
  for(const [times,count] of [[work.hands.september,11],[work.hands.november,30]]) {
    assert.equal(times.length,count)
    const heard=[]
    for(const [i,t] of times.map(presentation).entries()) {
      const {offset}=onset(month,t,[2500,6000],.03)
      // The last of the days leads its frame by 14 ms. The others are within 7.5.
      const limit=count===11 && i===10?1/60:.010
      assert.ok(Math.abs(offset)<limit,'Watch at '+t+' offset by '+offset)
      const tick=edges(slice(month,t-.009,t+.025))
      for(const prior of heard) assert.ok(correlation(tick,prior)<.48,'Repeated tick at '+t)
      heard.push(tick)
    }
  }
})

test('The hand hovers over the stop button twice without a switch click',()=>{
  const t=presentation(flight.select)
  const {offset,rise}=onset(month,t,[1000,3000])
  assert.ok(Math.abs(offset)<1/60 && rise>4)
  // The loudest 8 ms, in the band of the switch.
  const loudest=(a,b)=>{
    const part=band(slice(month,a-.1,b),1500,3500),steps=Math.floor((b-a-.008)/.002)
    return Math.max(...Array.from({length:steps},(_,i)=>level(slice(part,.1+i*.002,.108+i*.002))))
  }
  const click=loudest(t-.02,t+.04)
  const pause=[work.pen[1]+1,stage.shots.grasp-.2]
  const wait=[flight.months[1]+.38,flight.tray[0]-.07]
  for(const [a,b] of [pause.map(presentation),wait.map(presentation)]) {
    assert.ok(loudest(a,b)<click-2.5,'Switch at '+a)
  }
})

test('Eight cartons land on alternate stacks after the open pizza box',()=>{
  const landings=flight.pizzas.map(presentation),[open,...cartons]=landings
  const heard=landings.map(t=>onset(month,t,[200,900]))
  for(const [i,{offset}] of heard.entries()) assert.ok(Math.abs(offset)<1/60,'Box at '+landings[i]+' offset by '+offset)
  assert.ok(heard.reduce((sum,{rise})=>sum+rise,0)/heard.length>4.1)
  assert.equal(cartons.length,8)
  const stereo=cartons.map((t,i)=>{
    assert.ok(Math.abs(t-open-(i+1)*.4)<1e-6)
    return balance(band(slice(month,t-.15,t+.1),300,3000).subarray(frame(.14)))
  })
  const positions=flight.order.slice(1)
  assert.deepEqual(positions.map(Math.sign),[-1,1,-1,1,-1,1,-1,1])
  assert.ok(correlation(positions,stereo)>.5)
})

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

test('Light crackles over the chip, the map unfolds and the receiver keeps time',()=>{
  assert.equal(presentation(crossing.unlatch),72.5)
  assert.equal(presentation(crossing.reseat),306.1)
  assert.equal(presentation(crossing.glint),307.6)
  const [manifest,phone]=deskInserts.map(p=>p.start)
  // The chip, the corner of the binder and the question mark light without a note.
  for(const [dt,key] of [[.6,83],[2.04,86],[3.55,76]]) {
    assert.ok(note(slice(month,manifest+dt+.02,manifest+dt+.17),key)<-42,'A note at '+(manifest+dt))
  }
  const top=(a,b)=>bandLevel(month,manifest+a,manifest+b,5000,11000)
  const chip=top(.45,.65)
  assert.ok(chip>top(-.05,.2)+13 && chip>top(.8,1.1)+13,'Static on the chip')
  assert.ok(top(1.85,2)>top(1.4,1.65)+14,'The map unfolds')
  for(const [dt,key] of [[1.6,76],[4.6,73]]) hears(phone+dt,key)
  for(const t of [phone+.8,phone+5.83]) {
    const {offset,rise}=onset(month,t,[500,2000])
    assert.ok(Math.abs(offset)<1/60 && rise>3.8,'Handset at '+t)
  }
})

test('The route has no pencil under it, and the question mark is drawn in red',()=>{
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
  for(const at of [66.97,70.19]) assert.ok(Math.abs(correlation(edges(pencil),trace(at)))<.1,'Graphite at '+at)
  // The question mark opens from 67.39 to 67.62.
  const top=(a,b)=>bandLevel(month,a,b,5000,11000)
  const drawn=top(67.42,67.58)
  assert.ok(drawn>top(67.1,67.35)+8 && drawn>top(67.65,67.95)+11)
})

test('The clamps come down once, after the evidence on each desk',()=>{
  // The mechanism starts on the outgoing side of each musical edit.
  // Mapping its start through presentation() would play it eight seconds early.
  const [first,second]=deskInserts
  assert.equal(presentation(crossing.unlatch)-.98,71.52)
  const lowerAt=crossing.lowerAt+(second.start+second.seconds-second.at)
  assert.equal(lowerAt,304.73)
  // The felt guides run in the groove until the pads close. They are not
  // on the incoming side of the edit, where the same bow passes.
  const guides=a=>bandLevel(month,a,a+.65,6000,11500)
  const lift=guides(71.65)
  assert.ok(lift>guides(70.7)+4.8 && lift>guides(first.start-.35)+8.2)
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
    [[flight.together],[86]],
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

test('The star’s glow darkens with each transit, without a note',()=>{
  const glow=(a,b)=>bandLevel(month,a,b,4000,11000)
  for(const [i,t] of flight.dips.map(presentation).entries()) {
    assert.ok(glow(t+.6,t+1)>glow(t-.12,t+.12)+1.2,'Transit at '+t)
    assert.ok(note(slice(month,t+.02,t+.17),[81,83][i])<-38,'A note at '+t)
  }
})
