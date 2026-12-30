import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {filmCover,lead,pages,releasePage} from '../tools/previously-film.mjs'
import {withRewind} from '../src/previously/timeline.ts'
import {landing,start} from '../src/ending/timing.ts'
import october from '../art/october/cues.json' with {type:'json'}
import {byline,says} from '../src/previously/byline.ts'
import {titles} from '../src/astra/titles.ts'
import {byline as verse} from '../src/opus/words.ts'
import article from '../src/previously/article.json' with {type:'json'}

test('The rewind includes only selected article text and individual illustrations',()=>{
  assert.equal(pages.length,13)
  assert.equal(new Set(pages).size,pages.length)
  assert.deepEqual(article.filter(r=>r.kind==='line').map(r=>r.txt),['2026 will be faster.'])
  assert.doesNotMatch(JSON.stringify(article),/https?:|@|atlassian\.net|\/Users\/|data:image/i)
  for(const file of pages){
    assert.match(file,/^previously\/[a-z0-9-]+\.jpg$/)
    assert.equal(readFileSync('public/'+file).readUInt16BE(0),0xffd8)
  }
})

test('All public playback controls and accessible cues use the joined score clock',()=>{
  const months=['january','february','march','april','may','june','july','august','september','october']
  for(const [cut,n] of [['august',673],['september',873],['october',october.start+october.duration]]){
    const draft=readFileSync(cut+'.html','utf8')
    const list=months.slice(0,months.indexOf(cut)+1)
    const full=filmCover(releasePage(draft),list)
    assert.ok(full.includes('max="'+(n+lead)+'"'))
    assert.equal(full.includes('id="full"'),false)
    const matches=(html,re)=>[...html.matchAll(re)].map(m=>Number(m[1]))
    const sections=matches(full,/data-sources="(\d+)"/g)
    const shifts=matches(draft,/data-sources="(\d+)"/g).map(t=>t?t+lead:0)
    assert.deepEqual(sections,shifts)
    assert.deepEqual(matches(full,/<option value="(\d+)"/g),sections)
    assert.deepEqual(matches(full,/<button data-jump="(\d+)" aria-label="Play from/g),sections.slice(1))
    const original=matches(draft,/data-jump="([\d.]+)"/g)
    const shifted=matches(full.split('id="reader"')[1],/data-jump="([\d.]+)"/g)
    assert.deepEqual(shifted,original.map(t=>t?t+lead:0))
    assert.match(full,/data-jump="84" aria-label="Play 1:24 ·/)
    assert.ok(shifted.at(-1)<n+lead)
  }
  const cues=withRewind([[0,'The book'],[6.78,'January 2'],[12.15,'The five']])
  assert.deepEqual(cues.slice(-4).map(([time])=>time),[32,38.78,43.34,44.15])
  // The line in the opening is told once, and only where the page can show how a picture is drawn.
  const told=lines=>lines.filter(([,text])=>text.includes(says.join(' '))).map(([t])=>t)
  assert.deepEqual(told(cues),[]);assert.deepEqual(told(withRewind([[0,'The book']],true)),[0])
})

test('The line in the opening has the guest films’ type, place and ground, and leaves second 0 alone',()=>{
  // Everything that is painted, with what it is painted with.
  const paper=(width,height)=>{
    const done=[],kept=[];let now={globalAlpha:1,shadowBlur:0,shadowOffsetY:0,shadowColor:''}
    const c=new Proxy({canvas:{width,height},done,save(){kept.push({...now})},restore(){now=kept.pop()},measureText:()=>({width:10}),
      createLinearGradient:(...at)=>{const g=[at];return {g,addColorStop:(...stop)=>g.push(stop)}},
      fillRect:(...at)=>done.push(['ground',at,now.fillStyle.g,now.globalAlpha]),
      fillText:(text,...at)=>done.push([text,at,now.font,now.fillStyle,now.textAlign,now.shadowColor,now.shadowBlur,now.shadowOffsetY,now.globalAlpha])},
    {get:(o,k)=>k in o?o[k]:now[k],set:(o,k,v)=>{now[k]=v;return true}})
    return c
  }
  for(const [w,h] of [[1920,1080],[1376,970],[970,1322],[844,390],[390,844],[320,568]]){
    const own=(t,low=false)=>{const c=paper(w,h);byline(c,w,h,t,low);return c.done},plain=list=>list.map(([text,...rest])=>[text==='ground',...rest])
    const astra=paper(w,h),opus=paper(w,h);titles(astra,6.5);verse(opus,2,false)
    assert.deepEqual(plain(own(5)),plain(astra.done),w+'x'+h);assert.deepEqual(plain(own(5)),plain(opus.done))
    assert.deepEqual(own(5).slice(1).map(([text])=>text),w/h<1.2?[...says]:[says.join(' ')])
    // The cover, the first picture and all that comes after it are as they were.
    for(const low of [false,true])for(const t of [-1,0,.5,8.42,9,18])assert.deepEqual(own(t,low),[])
    // It is all there from 1.2 to 7.5 seconds. Its ground goes last.
    for(const t of [1.2,4,7.5])assert.deepEqual(own(t),own(5))
    for(let t=0;t<9;t+=.01){const [ground,...words]=own(t);if(ground)for(const text of words)assert.ok(text.at(-1)<=ground.at(-1))}
    // “Previously” and the line under it end above the ground.
    const size=Math.min(w*.124,h*.129);assert.ok(own(3)[0][1][1]>h*.5+size*.26+size*.17+size*.46)
  }
})

test('After December there is one place for the ending, on the cover and in Sources',()=>{
  const months=['january','february','march','april','may','june','july','august','september','october','november','december']
  const code="import('./tools/previously-film.mjs').then(async m=>{const {readFileSync}=await import('node:fs');console.log(JSON.stringify(m.filmCover(m.releasePage(readFileSync('december.html','utf8')),"+JSON.stringify(months)+")))})"
  const cover=ends=>JSON.parse(execFileSync(process.execPath,['--experimental-strip-types','--no-warnings','-e',code],{env:{...process.env,FILM_ENDS:ends}}))
  // Read from the ending's own clock, wherever its parts begin.
  const at=+(start+lead).toFixed(3),names=+(start+landing+lead).toFixed(3)
  for(const [ends,places] of [['december',[]],['landing',[at]],['credits',[at,names]]]){
    const html=cover(ends),nav=html.match(/<nav id="chapters"[^]*?<\/nav>/)[0],menu=html.match(/<select id="month">.*?<\/select>/)[0]
    assert.equal(nav.match(/<button/g).length,places.length?13:12)
    assert.equal(menu.match(/<option/g).length,places.length?14:13)
    assert.equal((html.match(/data-ending/g)??[]).length,places.length?3:0)
    if(!places.length)continue
    assert.match(nav,new RegExp('<button data-jump="'+at+'" data-ending aria-label="Play the ending" disabled><span>End<span class="suffix">ing</span></span></button></nav>$'))
    assert.match(menu,new RegExp('December</option><option value="'+at+'" data-ending>Ending</option></select>$'))
    // It is the last section of all, so the ending counts as its own place while it plays.
    const sections=html.split('<div data-sources="').slice(1)
    assert.equal(sections.length,14);assert.equal(parseFloat(sections.at(-1)),at)
    assert.deepEqual([...sections.at(-1).matchAll(/data-jump="([\d.]+)" aria-label="Play (\d+):(\d+) · (\w+)"/g)].map(([,t,m,s,name])=>[+t,m*60+ +s,name]),
      places.map((t,i)=>[t,Math.floor(t),['Ending','Credits'][i]]))
  }
})
