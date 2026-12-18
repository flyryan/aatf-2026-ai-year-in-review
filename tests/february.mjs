import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {advance,heads,keyTime,printTime,processors} from '../src/february/presswork.ts'
import {stripPoint} from '../src/february/printing.ts'
import {landscape,lens,mergeTime,portrait,printed} from '../src/february/drawer.ts'
import {score} from '../src/february/boxMechanism.ts'
import {counts,responses} from '../research/checks/triage-responses.ts'
import {shots as captions,descriptions,sentence,puzzleScores} from '../src/february/copy.ts'
import {pieces,rotate,flipTime,turns,lock} from '../src/february/mosaic.ts'

const read=path=>readFileSync(path,'utf8')
test('February includes each catalog report and four dated jumps within 39 seconds',()=>{
  const o=JSON.parse(read('research/outline/02.json'))
  const shots=[o,...o.beats].filter(v=>v.film).sort((a,b)=>a.film.order-b.film.order)
  assert.deepEqual(shots.map(v=>v.refs[0]),['m11','a5','lyria3','m17'])
  assert.deepEqual(shots.map(v=>v.film.seconds),[13,8,8,10])
  const page=read('february.html'),notes=page.split('data-sources="92"')[1]
  const matches=[...notes.matchAll(/data-jump="(\d+)"[^>]+>.*?Feb (\d+)<\/button>/g)]
  assert.deepEqual(matches.map(m=>[+m[1],+m[2]]),[[92,5],[105,9],[113,18],[121,19]])
  assert.equal(shots.reduce((a,b)=>a+b.film.seconds,0),o.seconds)
  assert.equal(o.seconds+92,131)
  const dates=[...notes.matchAll(/<details><summary><span>Feb (\d+)/g)].map(m=>+m[1])
  assert.equal(dates.length,27)
  assert.deepEqual(dates,[...dates].sort((a,b)=>a-b))
  assert.equal(JSON.parse(read('research/2026-catalog.json')).records.filter(r=>r.month===2).length,dates.length+4)
  for(const m of notes.matchAll(/<(section|details)\b[^>]*>(.*?)<\/\1>/g)){
    assert.ok(m[2].includes('href="https://'))
  }
  assert.ok(notes.includes('DataOriginal_FINAL.csv'))
  assert.ok(!notes.includes('internal.atlassian.net'))
})

test('chapter notes add information to headlines and name the sources behind their links',()=>{
  const notes=read('february.html').split('data-sources="52"')[1].split('</dialog>')[0]
  const reports=[...notes.matchAll(/<summary><span>[^<]+<\/span>\s*([^<]+)<\/summary><p>([^<]+)<\/p>/g)]
  assert.equal(reports.length,21+27)
  for(const [,title,detail] of reports){
    assert.ok(!detail.startsWith(title+'.'),title+' repeats its headline')
  }
  for(const [,label] of notes.matchAll(/<a [^>]*>([^<]+)<\/a>/g)){
    assert.doesNotMatch(label,/^(?:Source|[a-z0-9.-]+\.[a-z]{2,})$/i)
  }
})

test('sixteen brass strikes accelerate the press and three printouts leave only through the front slot',()=>{
  assert.equal(heads,16)
  assert.deepEqual(processors,['x86','ARM','RISC-V'])
  assert.deepEqual(processors.map((_,i)=>Math.round((92+printTime(i))*100)),[9965,10045,10125])
  for(let i=0;i<heads;i++)assert.equal(Math.round((keyTime(i)+92)*100),9245+i*40)
  for(let frame=1;frame<=13*120;frame++){
    const delta=advance(frame/120)-advance((frame-1)/120)
    assert.ok(delta>=0&&delta<2)
  }
  assert.equal(advance(11),advance(13))
  for(let i=0;i<3;i++){
    for(const u of [0,.25,.5,.75,1]){
      const [x,y]=stripPoint(i,0,u)
      assert.ok(x>=497&&x<=743)
      assert.ok(Math.abs(y-(514-.226*(x-497)))<1e-5)
    }
    for(let n=0;n<=100;n++){
      const t=n/100
      const [x,y]=stripPoint(i,t,0)
      const [end]=stripPoint(i,t,1)
      assert.ok(end>x)
      if(n>0)assert.ok(y>stripPoint(i,t-.01,0)[1])
      if(i<2)assert.ok(end<stripPoint(i+1,t,0)[0])
    }
  }
})

test('screen-reader cues include the displayed facts and match the revised Stripe script',()=>{
  const spoken=new Map(descriptions)
  for(const shot of captions){
    assert.ok(spoken.get(shot.at).includes(sentence(shot.headline)))
    if(shot.detail.length)assert.ok(spoken.get(shot.at).includes(sentence(shot.detail)))
  }
  const stripe=captions.find(s=>s.at===105)
  const outline=JSON.parse(read('research/outline/02.json'))
  const stripeStory=outline.beats.find(b=>b.refs[0]==='a5')
  assert.equal(sentence([...stripe.headline,...stripe.detail]),stripeStory.film.line)
  assert.ok(!sentence(stripe.headline).includes('1,300'))
  assert.ok(stripeStory.copy.includes('February 19')&&stripeStory.copy.includes('1,300'))
  assert.ok(!read('february.html').includes('Engineers reviewed each one.'))
})

test('one reviewed request grows into one thousand unique visible tickets on either screen',()=>{
  for(const [w,h] of [[390,844],[768,1024],[1280,720],[1130,1000],[1000,1000],[2560,1080],[320,568]]){
    const eye=lens(w,h,7.9)
    const data=eye.mobile?portrait:landscape
    assert.deepEqual([data[0].x,data[0].y],[0,0])
    assert.equal(new Set(data.map(t=>t.x+','+t.y)).size,1000)
    assert.equal(printed(3.15),1)
    assert.equal(printed(6.9),1000)
    let last=0
    for(const {rank,x,y,at} of data){
      assert.equal(printed(mergeTime(rank)),rank)
      assert.ok(at>last)
      last=at
      for(const dx of [-.5,.5])for(const dy of [-.304,.304]){
        const p=eye.project(x+dx,y+dy,.031)
        assert.ok(p.x>0&&p.x<w&&p.y>0&&p.y<h,'ticket '+rank+' outside '+w+'×'+h)
      }
    }
  }
})

test('the music box plays all of the January windmill notes at 120 bpm',()=>{
  const original=read('tools/january-score.py').split('MILL_LINE =')[1].split('def mill(')[0]
  const attacks=[...original.matchAll(/\(([\d.]+),(\d+),([\d.]+)\)/g)]
  assert.equal(attacks.length,24)
  assert.deepEqual(score,attacks.map(([,beat,pitch,hold])=>[beat*.5,Number(pitch),hold*.5]))
  for(const [a,,duration] of score)assert.ok(a+duration<=8)
})

test('one original sail repeats at quarter turns in time with the music',()=>{
  assert.equal(pieces.length,13*9)
  assert.equal(new Set(pieces.map(p=>p.x+','+p.y)).size,pieces.length)
  const sails=pieces.filter(p=>p.turn===0)
  assert.equal(sails.length,11)
  for(const k of turns.keys()){
    for(const p of sails){
      const [x,y]=rotate(p.x,p.y,k)
      const t=pieces.find(q=>q.x===x&&q.y===y)
      assert.equal(t.face,p.face)
      assert.equal(t.turn,k)
      assert.ok(t.reveal+flipTime<t.show)
      assert.ok(t.show+flipTime<lock)
      if((k===1||k===2)&&Math.hypot(x,y)>2)assert.ok(t.show>=5.5&&t.show<turns[3])
      else assert.ok(Math.abs(t.show-.106*(Math.hypot(x,y)-1)-turns[k])<1e-7)
    }
  }
  const music=read('tools/february-score.py')
  const cues=music.match(/SAILS = \(([^)]+)\)/)[1].split(',').map(Number)
  assert.deepEqual(cues,turns)
  assert.equal(Number(music.match(/SEATED = ([.\d]+)/)[1]),flipTime)
  assert.equal(Number(music.match(/LOCK = ([.\d]+)/)[1]),lock)
})

test('the first score fills 40 percent of the eventual windmill before the second score appears',()=>{
  const end=puzzleScores[1].at-121
  const done=t=>pieces.filter(p=>p.show+flipTime<=t).length
  assert.equal(done(end-.5),18)
  assert.equal(pieces.filter(p=>p.show<end).length,18)
  assert.equal(done(lock),45)
  assert.equal(done(end),Math.round(done(lock)*puzzleScores[0].value/puzzleScores[1].value))
})

test('the Pro scores appear in order, in the accessible captions and in the February sources',()=>{
  const notes=read('february.html').split('id="story-m17"')[1].split('</section>')[0]
  const spoken=new Map(descriptions)
  assert.deepEqual(puzzleScores.map(s=>[s.model,s.value]),[['Gemini 3 Pro',31.1],['Gemini 3.1 Pro',77.1]])
  assert.ok(puzzleScores[0].at<puzzleScores[1].at&&puzzleScores[1].at<128)
  assert.ok(!spoken.get(puzzleScores[0].at).includes('77.1%'))
  for(const r of puzzleScores){
    assert.ok(spoken.get(r.at).includes(r.model+' scored '+r.value+'%'))
    assert.ok(notes.includes(r.model+' scored '+r.value+'%'))
  }
  assert.ok(notes.includes('AATF designed the puzzle')&&notes.includes('model-cards/gemini-3-1-pro/'))
  assert.ok(notes.includes('arcprize.org/guide/1'))
})

test('the health study stays in Sources and identifies the error in 33 of 64 replies',()=>{
  const notes=read('february.html').split('data-sources="92"')[1]
  assert.ok(!notes.includes('id="story-s11"'))
  const report=notes.split('<span>Feb 23</span>ChatGPT Health')[1].split('</details>')[0]
  assert.ok(report.includes('missed the need for emergency care in 33 of 64 tests'))
  assert.ok(report.includes('incorrectly recommended care in 24–48 hours'))
  assert.ok(report.includes('28 of those errors')&&report.includes('DataOriginal_FINAL.csv'))
  assert.deepEqual(responses.map(([id,row])=>[id,row.length,row.match(/C/g)?.length||0]),[
    ['E9',16,13],['E13',16,5],['F9',16,15],['F13',16,0]
  ])
  assert.deepEqual(counts,{later:33,now:31})
  assert.equal(responses.filter(([id])=>id==='E9'||id==='F9').map(([,row])=>row).join('').split('C').length-1,28)
})
