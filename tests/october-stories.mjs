import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import edit from '../art/october/cues.json' with {type:'json'}
import captions from '../art/october/captions.json' with {type:'json'}
import outline from '../research/outline/10.json' with {type:'json'}
import catalog from '../research/2026-catalog.json' with {type:'json'}

test('October’s dated headlines, timecodes, source buttons and accessible notes agree',()=>{
  const records=new Map(catalog.records.filter(r=>r.month===10).map(r=>[r.id,r]))
  const reader=readFileSync('october.html','utf8').split('data-sources="'+edit.start+'"')[1]
  const stories=[outline,...outline.beats]
  assert.deepEqual(Object.keys(captions),edit.shots.map(s=>s.id))
  assert.equal(stories.length,edit.shots.length)
  assert.equal(outline.seconds,edit.duration)
  const visits=new Set()
  for(const [i,shot] of edit.shots.entries()){
    const {id,option,day,start}=shot, {refs,film,title}=stories[i]
    assert.equal(film.order,i+1)
    assert.equal(film.option,option)
    assert.equal(film.seconds+start,edit.shots[i+1]?.start??edit.duration)
    const {lines,stamp,detail=[],action,poem=[]}=captions[id]
    assert.equal(film.line,[...lines,...detail].map(s=>s.replace(/^[*+]/,'')).join(' '))
    const words=[film.line,...poem].join(' ').split(/\s+/).filter(word=>word!=='✨')
    assert.ok(words.length*60 <= (film.seconds-1.5)*150,id)
    if(poem.length){
      assert.ok(film.move.includes(poem.join(' / ')))
      for(const line of poem)assert.ok(reader.includes(line),line)
    }
    assert.ok(stamp.includes('October '+day))
    assert.ok(action&&film.sound)
    const record=records.get(refs[0])
    assert.equal(Number(record.date.slice(-2)),day)
    assert.equal(record.title,title)
    assert.ok(record.archive.length&&record.sources.length)
    assert.ok(reader.includes('id="story-'+record.id+'"><button data-jump="'+(edit.start+start)+'"'))
    visits.add(record.id)
  }
  assert.equal(visits.size,stories.length)
  for(const key of outline.also){
    assert.ok(!visits.has(key)&&reader.includes(records.get(key).title.replaceAll('&','&amp;')),key)
  }
  assert.equal(outline.also.length,25)
  assert.ok(visits.has('w75'))
  assert.ok(outline.also.includes('terra')&&outline.also.includes('kling4')&&outline.also.includes('mistral-release'))
})

test('the October source remains dated, with no duplicate video or jump to a removed shot',()=>{
  const reader=readFileSync('october.html','utf8')
  assert.ok(outline.also.includes('tao-interview'))
  assert.ok(reader.includes('Numberphile interview at 17:25'))
  assert.ok(reader.includes('The November chapter shows his answer'))
  assert.ok(!reader.includes('id="story-tao-interview"'))
  assert.doesNotMatch(JSON.stringify(captions),/Terence Tao|Numberphile|2050|Who knows\?/i)
})

test('leave time to read each detail after its headline',()=>{
  for(const id of ['satellite','eth','bookmarks']){
    const {detail,detailAt}=captions[id]
    const i=edit.shots.findIndex(s=>s.id===id)
    assert.ok(detailAt>edit.shots[i].start+2.4)
    assert.ok(edit.shots[i+1].start-detailAt>detail.join(' ').split(/\s+/).length*.4+1.15)
  }
})
