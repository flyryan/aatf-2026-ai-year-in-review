import assert from 'node:assert/strict'
import test from 'node:test'
import {execFileSync} from 'node:child_process'
import {existsSync,mkdtempSync,readFileSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {credit,joinScore,lead} from '../tools/previously-film.mjs'
import {at,lasts,credits,landing,duration,length,start} from '../src/ending/timing.ts'
import {at as snow} from '../src/ending/snow/times.ts'
import {beats as pool} from '../src/ending/pool/clock.ts'
import {cards} from '../src/ending/names/cards.ts'
import {cue as year} from '../src/ending/year/time.ts'

const json=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))
const probe=(path,...show)=>JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','a:0',...show,'-of','json',path],{maxBuffer:1<<28}))
const cues=json('art/ending/score/cues.json'),notes=json('art/ending/score/music-notes.json')
const hit=(station,t)=>cues.stations[station].hits.some(h=>Math.abs(h.t-t)<.021)

test('the score runs on the clock of the ending',()=>{
  assert.equal(cues.duration,duration)
  assert.deepEqual(Object.keys(cues.stations),['landing',...Object.keys(at)])
  assert.equal(cues.stations.landing.lasts,landing)
  assert.ok(Math.abs(landing+credits-duration)<.0001)
  for(const id in at){
    assert.ok(Math.abs(cues.stations[id].start-landing-at[id])<.0001,id)
    assert.ok(Math.abs(cues.stations[id].lasts-lasts[id])<.0001,id)
  }
  for(const [id,s] of Object.entries(cues.stations))for(const h of s.hits)
    assert.ok(h.t>=0&&h.t<s.lasts,id+' '+h.what)
})

test('the notes and sounds of the landing and the morning lie on the picture',()=>{
  const room=json('art/ending/landing/cues.json'),dawn=json('art/ending/landing/dawn.json')
  for(const t of [...room.dots,room.looksUp,room.digit.lands,room.glow])assert.ok(hit('landing',t),'landing '+t)
  for(const t of [dawn.wakes,...dawn.dots])assert.ok(hit('dawn',t),'dawn '+t)
  const heard=name=>cues.effects.filter(e=>e.name===name).map(e=>e.t)
  const near=(a,b,by)=>assert.ok(a.length===b.length&&a.every((t,i)=>Math.abs(t-b[i])<=by),a+' ≠ '+b)
  near(heard('tap'),room.wood.filter(t=>!room.eraser.includes(t)),.012)
  near(heard('rubber tap'),room.eraser,.005)
  near(heard('dot'),room.dots,.005)
  near(heard('lamp'),[room.lampOff,room.lampOn],.005)
  // Light first. The bang needs three seconds to get here.
  near(heard('firework'),room.flashes.map(f=>f.at+3),.15)
})

test('the great moments between them lie on the picture too',()=>{
  const from=id=>cards.find(c=>c.id===id).from
  for(const [station,...times] of [['snow',snow.paint,snow.furred,snow.play,snow.enter],['pool',pool.under,pool.plan,pool.film],['year',year.first],['names',from('source')]])
    for(const t of times)assert.ok(hit(station,t),station+' '+t)
})

test('July plays its own three recordings, one after the other, at 132 beats a minute',()=>{
  const {first,second,third,thin,beat}=notes.cues
  assert.ok(Math.abs(beat-60/132)<.0001)
  for(const [a,b] of [[first,second],[second,third],[third,thin]])assert.ok(Math.abs(b-a-16*beat)<.001)
  assert.ok(thin<lasts.music)
  assert.ok(notes.notes.every((n,i,all)=>!i||n.t>=all[i-1].t))
})

// December's sound with the ending behind it is made again whenever December changes,
// and goes into Git with the release: python3 tools/ending/audio/join.py
const joined=existsSync('public/ending/review.m4a'),later=joined?false:'public/ending/review.m4a has not been made here'

test('the files have the film’s format and the exact length',()=>{
  for(const [path,seconds] of [['public/ending/score.m4a',duration],...(joined?[['public/ending/review.m4a',length]]:[])]){
    const {streams:[s],format}=probe(path,'-show_entries','stream=codec_name,profile,sample_rate,channels,start_time,duration:format_tags=comment')
    assert.deepEqual([s.codec_name,s.profile,s.sample_rate,s.channels,+s.start_time],['aac','LC','48000',2,0],path)
    assert.ok(Math.abs(s.duration-seconds)<.022,path+' '+s.duration)
    assert.ok(format.tags.comment.includes(readFileSync('art/opus/credit.txt','utf8').trim()),path)
  }
  assert.ok(statSync('public/ending/score.m4a').size<6e6)
})

test('December’s sound comes through the joint untouched',{skip:later},()=>{
  const packets=path=>probe(path,'-show_packets','-show_data_hash','md5','-show_entries','packet=pts,data_hash').packets
  const old=packets('public/december/review.m4a'),film=packets('public/ending/review.m4a')
  const same=film.findIndex((p,i)=>p.pts!==old[i]?.pts||p.data_hash!==old[i].data_hash)
  assert.ok(same*1024/48000>start-1.1,'December changes at packet '+same)
  assert.ok(film.every((p,i)=>!i||p.pts-film[i-1].pts===1024),'a gap between packets')
})

test('the released film keeps every credit when the prologue is joined to the ending',{skip:later},()=>{
  const folder=mkdtempSync(join(tmpdir(),'ending-')),out=join(folder,'score.m4a')
  try{
    joinScore('ending/review.m4a',length+lead,out)
    const {format}=probe(out,'-show_entries','format_tags=comment')
    assert.equal(format.tags.comment,credit(true))
    // The licence of the voices asks for these three.
    for(const part of ['VocalSet','https://doi.org/10.5281/zenodo.1442513','CC BY 4.0'])assert.ok(format.tags.comment.includes(part),part)
    assert.equal(format.tags.comment,probe('public/ending/review.m4a','-show_entries','format_tags=comment').format.tags.comment)
  }finally{rmSync(folder,{recursive:true,force:true})}
})
