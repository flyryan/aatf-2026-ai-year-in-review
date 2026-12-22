import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {stock,groups,strips,spares,listens} from '../src/december/media.ts'
import {at,track,end,captionAt} from '../src/december/timing.ts'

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
test('December only includes stories with a matching AI News Daily item',()=>{
  const {records}=JSON.parse(readFileSync('research/2026-catalog.json','utf8'))
  const html=readFileSync('december.html','utf8').split('data-sources="1540"')[1]
  assert.ok(html)
  const dec=records.filter(r=>r.month===12)
  for(const id of html.matchAll(/id="story-([^"]+)"/g)){
    const record=dec.find(r=>r.id===id[1])
    assert.ok(record.archive.some(url=>url.startsWith('https://news.aatf.ai/?date=')&&url.includes('#item-')),id[1])
  }
  assert.equal(html.match(/id="story-/g)?.length,26)
  assert.doesNotMatch(html,/Lost Voice Choir/i)
})
