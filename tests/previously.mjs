import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {filmCover,lead,pages,releasePage} from '../tools/previously-film.mjs'
import {withRewind} from '../src/previously/timeline.ts'
import october from '../art/october/cues.json' with {type:'json'}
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
})
