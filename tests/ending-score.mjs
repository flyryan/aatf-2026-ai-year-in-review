import assert from 'node:assert/strict'
import test from 'node:test'
import {execFileSync} from 'node:child_process'
import {existsSync,mkdtempSync,readFileSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {credit,joinScore,lead} from '../tools/previously-film.mjs'
import {at,lasts,credits,landing,duration,length,start} from '../src/ending/timing.ts'
import {at as snow,more} from '../src/ending/snow/times.ts'
import {cues as lamp} from '../src/ending/lamp/cues.ts'
import {cues as swirl} from '../src/ending/swirl/place.ts'
import * as films from '../src/ending/films/clock.ts'
import {beats as pool} from '../src/ending/pool/clock.ts'
import {cards} from '../src/ending/names/cards.ts'
import {cue as year} from '../src/ending/year/time.ts'

const json=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))
const probe=(path,...show)=>JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','a:0',...show,'-of','json',path],{maxBuffer:1<<28}))
const cues=json('art/ending/score/cues.json'),notes=json('art/ending/score/music-notes.json')
// The page's own file draws, so its table is read, not imported.
const open=Object.fromEntries([...readFileSync('src/ending/open/index.ts','utf8').match(/const when=\{([^}]*)\}/)[1].matchAll(/(\w+):(-?[\d.]+)/g)].map(m=>[m[1],+m[2]]))
const hit=(station,t)=>cues.stations[station].hits.some(h=>Math.abs(h.t-t)<.021)

test('the score runs on the clock of the ending',()=>{
  assert.ok(Math.abs(cues.duration-duration)<.0001)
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

const heard=name=>cues.effects.filter(e=>e.name===name).map(e=>e.t)
const near=(a,b,by,what='')=>assert.ok(a.length===b.length&&a.every((t,i)=>Math.abs(t-b[i])<=by),what+' '+a+' ≠ '+b)

test('the notes and sounds of the landing and the morning lie on the picture',()=>{
  const room=json('art/ending/landing/cues.json'),dawn=json('art/ending/dawn/dawn.json')
  for(const t of [...room.dots,room.looksUp,room.digit.lands,room.keys])assert.ok(hit('landing',t),'landing '+t)
  for(const t of [dawn.wakes,...dawn.dots])assert.ok(hit('dawn',t),'dawn '+t)
  near(heard('tap'),room.wood,.012)
  near(heard('dot'),room.dots,.005)
  near(heard('the dot grows'),room.circles.map(c=>c[0]),.005)
  near(heard('the stool slides'),room.scoot.map(h=>h.start),.005)
  near(heard('the stool stands'),room.scoot.map(h=>h.end),.005)
  const [push,turn]=room.scoot
  near(heard('his paw takes the edge'),[push.takes],.005)
  near(heard('his paw lands on the desk'),[push.home],.005)
  near(heard('his paw pushes off'),room.pushes,.005)
  near(heard('the seat turns'),[turn.turn.start],.005)
  near(heard('his paw on the sill'),room.sill,.005)
  near(heard('he pulls the stool up'),[room.pulls[0]],.005)
  near(heard('the page turns'),[room.leaf.lift],.03)
  near(heard('he smooths it'),[room.leaf.smooths[0]],.005)
  near(heard('his paw holds the pad'),[room.paws.holds[0]],.005)
  near(heard('pencil down'),[room.laid[1]],.005)
  near(heard('point on paper'),room.paper,.005)
  near(heard('lamp'),[room.lampOff],.005)
  near(heard('the set falls asleep'),[room.lampOff],.02)
  near(heard('his paw meets the lever'),[room.press.touches],.005)
  // A burst is light and bang at once. The recording begins 5 ms before its crack.
  near(heard('firework'),room.flashes.map(f=>f.at),.006)
  // Each rocket begins so softly that it is noticed when his ears turn to it.
  near(heard('a rocket goes up'),room.flashes.map(f=>f.whistle-.08),.18)
  assert.ok(room.flashes.every(f=>f.x>.3),'the window is on the right')
})

test('the great moments between them lie on the picture too',()=>{
  const from=id=>cards.find(c=>c.id===id).from
  for(const [station,...times] of [['open',open.finds,open.edge,open.panes],['snow',...[snow.paint,snow.furred,snow.play,snow.enter].map(t=>t+more)],['swirl',swirl.stroke,swirl.one,swirl.ten,swirl.whirl,swirl.green],
    ['pool',pool.under,pool.plan,pool.film,pool.out],['films',films.whale.dive,films.town.write[0],films.fold.lift,...films.scene.moves,films.town.street],['lamp',lamp.click,lamp.rocket,lamp.burst],['year',...year.days,year.made,year.lift,year.full],['names',from('source')]])
    for(const t of times)assert.ok(hit(station,t),station+' '+t)
})

test('the hand in the films is heard when it presses',()=>{
  const from=cues.stations.films.start,{fold,scene}=films,[,,,harp,song]=films.cuts.map(c=>c.from)
  for(const [name,at] of [['takes the playhead',harp-.62],['picks the song',song],['picks Fold',fold.lift-.42],['takes the slider',fold.back],['picks Set',scene.from-.12]])near(heard(name),[from+at],.003,name)
  near(heard('a line inside the hill'),films.town.lines.map(t=>from+t),.003)
})

test('the pause in the player stops the music, and play lets it go on in time',()=>{
  const at0=cues.stations.swirl.start,{pause,play,circle,note}=swirl
  assert.ok(hit('swirl',pause)&&hit('swirl',play))
  const beats=(play-pause)/.4
  assert.ok(Math.abs(beats-Math.round(beats))<1e-6,'the gap is not a number of whole beats: '+beats)
  near(heard('pause'),[at0+pause],.06);near(heard('play'),[at0+play],.09)
  near(heard('circle').filter(t=>t>at0),[at0+circle[0]],.01)
  assert.ok(cues.effects.some(e=>e.name==='writing'&&Math.abs(e.t-at0-note[0])<.01),'the note is written in silence')
  // Only the room, the pencil and the pointer are heard in between.
  const {lufs,step,first}=cues.loudness,loudest=(a,b)=>Math.max(...lufs.slice(Math.ceil((a-first)/step),Math.floor((b-first)/step)+1))
  assert.ok(loudest(at0+pause+.5,at0+play-.5)<loudest(at0+pause-2,at0+pause)-6,'the pause is not quiet')
})

test('snow ends as notes, and each flake says where',()=>{
  const flakes=json('art/ending/score/flakes.json'),plucked=[...cues.stations.snow.notes['gold/harp'],...cues.stations.snow.notes['band/violin-pizz']]
  for(const {t,midi} of flakes)assert.ok(plucked.some(([at,note])=>Math.abs(at-t)<.02&&note===midi),t+' '+midi)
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
  // 128 kbit/s, and no more than that.
  assert.ok(statSync('public/ending/score.m4a').size<17000*duration)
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
