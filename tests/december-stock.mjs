import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {stock,groups,strips,spares,listens,folio,folds,typeset} from '../src/december/media.ts'
import {at,track,end,captionAt,land,start} from '../src/december/timing.ts'

test('direct jumps, adjacent dissolves and reduced motion share the December plates',()=>{
  const byTime=t=>stock.findLast(s=>s.start<=t).names
  const keys=new Set()
  for(const [chapter,names] of Object.entries(groups))for(const id of names){
    assert.ok(!keys.has(id),id)
    keys.add(id)
    assert.ok(existsSync('public/'+(id==='crest'?'brand/aatf':chapter+'/'+id)+'.webp'),id)
  }
  for(const shot of stock)for(const id of shot.names)assert.ok(keys.has(id),id)
  for(const t of [at.astra-.48,at.astra+.22,at.scanner+.02,at.constants+.17]){
    for(const key of strips)assert.ok(byTime(t).includes(key),t+' '+key)
  }
  assert.ok(!byTime(0).includes('winter'))
  assert.ok(byTime(at.astra-.3).includes('coast'))
  assert.ok(byTime(at.scanner+.04).includes('archive'))
  assert.ok(!byTime(at.constants+.5).includes('frames'))
  for(const key of spares)assert.ok(existsSync('public/astra/'+key+'.webp'))
  for(const file of listens)assert.ok(existsSync('public/astra/'+file))
  for(let frame=0;frame<end*60;frame++){
    const t=frame/60,still=track[captionAt(t)].still
    for(const key of byTime(still))assert.ok(byTime(t).includes(key),t+' '+key)
  }
})
test('Claude’s art loads at its own cut, and neither neighbour waits for it',()=>{
  const byTime=t=>stock.findLast(s=>s.start<=t).names
  for(const t of [at.opus,at.opus+1/60,at.pretraining-folds-1/60])assert.equal(byTime(t),folio)
  // Its last beats fold the station up, so they have the art of both.
  for(const t of [at.pretraining-folds,at.pretraining-1/60])assert.deepEqual(byTime(t),[...folio,'engine','coach','concourse'])
  for(const t of [at.opus-1/60,at.pretraining,at.pretraining+1/60]){
    const names=byTime(t)
    assert.ok(names.includes(t<at.opus?'sidereal':'concourse'))
    for(const key of ['cheek',...groups.opus])assert.ok(!names.includes(key),t+' '+key)
  }
  // The art changes over on the same instant as the picture, even when the
  // clock comes back a few microseconds short of the cut.
  for(const cut of [at.opus,at.pretraining])for(const slip of [-4.9e-4,-2e-5,2e-5]){
    assert.equal(land(cut+slip),cut)
    assert.equal(byTime(cut+slip),byTime(cut))
  }
})
test('a jump anywhere into Claude’s film asks for its typefaces, also where the station folds up',()=>{
  const shot=t=>stock.findLast(s=>s.start<=t)
  for(let t=at.opus;t<at.pretraining;t+=.1)assert.ok(typeset(shot(t).names),String(t))
  // Nobody else waits for them.
  for(const s of stock)if(s.start<at.opus-.01||s.start>=at.pretraining-.01)assert.ok(!typeset(s.names),String(s.start))
  assert.match(readFileSync('src/december/reel.ts','utf8'),/scene\(.+typeset\(item\.names\)\?lettering/)
})
test('December only includes stories with a matching AI News Daily item',()=>{
  const {records}=JSON.parse(readFileSync('research/2026-catalog.json','utf8'))
  const html=readFileSync('december.html','utf8').split('data-sources="1540"')[1]
  assert.ok(html)
  const dec=records.filter(r=>r.month===12)
  for(const id of html.matchAll(/id="story-([^"]+)"/g)){
    // Claude's film belongs to the story of the release that made it.
    const record=dec.find(r=>r.id===(id[1]==='opus'?'claude56':id[1]))
    assert.ok(record.archive.some(url=>url.startsWith('https://news.aatf.ai/?date=')&&url.includes('#item-')),id[1])
  }
  assert.equal(html.match(/id="story-/g)?.length,32)
  assert.doesNotMatch(html,/Lost Voice Choir/i)
})
test('Sources can jump to both cuts around Claude’s film',()=>{
  const html=readFileSync('december.html','utf8')
  const jump=id=>Number(html.match(new RegExp('id="story-'+id+'"><button data-jump="([\\d.]+)"'))?.[1])
  assert.equal(jump('claude56'),start+at.claude)
  assert.equal(jump('opus'),start+at.opus)
  assert.equal(jump('pretraining'),start+at.pretraining)
  assert.ok(html.indexOf('story-claude56')<html.indexOf('story-opus')&&html.indexOf('story-opus')<html.indexOf('story-pretraining'))
  // Both numbers follow the cue sheet: where December ends is where the closing starts.
  const last=Math.round((start+end)*10)/10,clock=Math.floor(last/60)+':'+String(Math.floor(last%60)).padStart(2,'0')
  assert.ok(html.includes('max="'+last+'"'))
  assert.ok(html.includes('0:00 / '+clock))
  // The player looks up the shot for the same number it was given.
  for(const id of ['opus','pretraining'])for(const lead of [0,32]){
    assert.equal(land(jump(id)+lead-lead-start),at[id])
  }
})

test('Claude’s film credits its recordings and every writer it quotes in Sources',()=>{
  const page=readFileSync('december.html','utf8'),from=page.indexOf('id="story-opus"')
  const story=page.slice(from,page.indexOf('</section>',from))
  const links=new Set([...story.matchAll(/href="([^"]+)"/g)].map(m=>m[1].replaceAll('&amp;','&').replaceAll('&#39;',"'")))
  const inked=readFileSync('art/opus/writing-sources.txt','utf8')
  const lines=JSON.parse(readFileSync('art/opus/lines.json','utf8')),used=lines.filter(({text})=>inked.split(/[|/\n]/).some(part=>part.trim()===text))
  assert.equal(used.length,Number(inked.match(/^LINES \((\d+)/)[1]))
  assert.equal([...story.matchAll(/<q /g)].length,used.length)
  for(const {source,lang,text} of used){
    assert.ok(story.includes('<q lang="'+lang+'"'),text)
    if(source.startsWith('https:'))assert.ok(links.has(source),source)
  }
  assert.ok([...links].every(url=>url.startsWith('https:')))
  // The choir’s license asks for its credit wherever the film plays.
  for(const [url] of readFileSync('art/opus/credit.txt','utf8').matchAll(/https:\/\/[^\s,]*[^\s,.]/g))assert.ok(links.has(url),url)
  assert.match(story,/VocalSet[^<]+Wilkins/)
})
