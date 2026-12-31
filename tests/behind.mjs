import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'

const text=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(text(p))
const there=p=>existsSync(new URL('../'+p,import.meta.url))

test('the sheet has a row for every change, in order, and a place for every frame',()=>{
  const {rows,columns}=json('behind/data/history.json')
  assert.ok(rows.length>1400&&columns.length===20)
  rows.forEach(([sha,when,mask,subject],i)=>{
    assert.match(sha,/^[0-9a-f]{7,40}$/);assert.ok(subject);assert.ok(mask>=0&&mask<2**columns.length)
    if(i)assert.ok(when>=rows[i-1][1],'row '+i+' is out of order')
  })
  const pins=[...text('behind/src/days.ts').matchAll(/shot:'([\w-]+)',row:'([^']+)',from:(\d+),at:(\d+)/g)]
  assert.equal(pins.length,7)
  for(const [,shot,start,from,at] of pins){
    const row=rows.find(r=>r[3].startsWith(start))
    assert.ok(row,start);assert.ok(row[2]>>from&1,start+' is not in its column')
    assert.ok(+at>+from||+at+4<=+from,shot+' lies on its own mark')
    assert.ok(there(`behind/public/pictures/${shot}.webp`),shot)
  }
})

test('every marked sentence stands in its prompt, letter for letter',()=>{
  const source=text('behind/src/prompts.ts')
  for(const [,name,list] of source.matchAll(/\{name:'([\w-]+)'.*?left:\[(.*?)\]/g)){
    const {prompt}=json(`art/briefs/${name}.json`)
    for(const [,words] of list.matchAll(/'([^']+)'/g))assert.ok(prompt.includes(words),`${name}: ${words}`)
  }
  const {prompt}=json('art/briefs/overture-head.json')
  for(const [,words] of source.match(/skunky\.prompt,\[(.*?)\]/)[1].matchAll(/'([^']+)'/g))assert.ok(prompt.includes(words),words)
})

test('the score is read to its last bar and lasts as long as the film it belongs to',async()=>{
  const code=text('behind/src/score.ts'),{stripTypeScriptTypes}=await import('node:module')
  const body=stripTypeScriptTypes(code.slice(code.indexOf('type Note'),code.indexOf('export function score')))
  const {read}=await import('data:text/javascript,'+encodeURIComponent(body))
  const {notes,passages,bars}=read(text('art/astra/City.abc'))
  assert.equal(bars,38);assert.equal(passages.length,9);assert.equal(passages[0].bar,0)
  // The glass: F sharp and E end the strings, then D, E, F sharp, A and the high D.
  assert.deepEqual(notes.slice(2,7).map(n=>n.pitch),[74,76,78,81,86])
  for(const [i,n] of notes.entries())if(i)assert.ok(n.at>=notes[i-1].at+notes[i-1].long)
})

test('notes are quoted only as they were cleared for the film',()=>{
  const cleared=JSON.stringify(json('src/ending/says.json'))
  for(const shot of json('behind/data/shots.json'))for(const note of shot.notes)
    assert.ok(cleared.includes(JSON.stringify(note.text).slice(1,-1)),note.text)
})
