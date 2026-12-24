import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import edit from '../art/october/cues.json' with {type:'json'}
import captions from '../art/october/captions.json' with {type:'json'}
import outline from '../research/outline/10.json' with {type:'json'}
import {track} from '../src/october/cards.ts'
import catalog from '../research/2026-catalog.json' with {type:'json'}

function script(card){
  const {lines,creditLine,detail=[]}=card
  const parts=lines.map(s=>s.replace(/^[*+]/,''))
  if(creditLine)parts.push('('+creditLine+')')
  parts.push(...detail)
  return parts.join(' ')
}

test('The main diagnosis caption identifies the simulation before showing the scores',()=>{
  const {lines,detail}=captions.diagnosis
  assert.match(lines.join(' '),/56 simulated cases.*Microsoft’s AI.*doctors/)
  assert.match(detail.join(' '),/Doctors got 36%.*AI got 82%/)
})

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
    const {stamp,action,poem=[]}=captions[id]
    const cards=[captions[id],captions[id].follow].filter(Boolean)
    assert.equal(film.line,cards.map(script).join('\n'))
    const own=cards.some(card=>card.at!==undefined)
    assert.deepEqual(film.cues,own?cards.map(({at=start})=>({at:Number((at-start).toFixed(3))})):undefined,id)
    if(poem.length){
      const words=[film.line,...poem].join(' ').split(/\s+/).filter(word=>word!=='✨')
      assert.ok(words.length*60 <= (film.seconds-1.5)*150,id)
    }
    if(poem.length){
      assert.ok(film.move.includes(poem.join(' / ')))
      for(const line of poem)assert.ok(reader.includes(line),line)
    }
    if(id==='library')assert.equal(stamp,'August 1  ·  Two months earlier')
    else assert.ok(stamp.includes('October '+day))
    assert.ok(action&&film.sound)
    const record=records.get(refs[0])
    // Both reactions and the monitor report look back at October 6. Keep
    // the date each was published on its source, distinct from the event.
    const published={witness:8,moonrise:9,monitor:20}
    assert.equal(Number(record.date.slice(-2)),published[id]??day)
    assert.equal(record.title,title)
    assert.ok(record.archive.length&&record.sources.length)
    assert.ok(reader.includes('id="story-'+record.id+'"><button data-jump="'+(edit.start+start)+'"'))
    visits.add(record.id)
  }
  assert.equal(visits.size,stories.length)
  for(const key of outline.also){
    assert.ok(!visits.has(key)&&reader.includes(records.get(key).title.replaceAll('&','&amp;')),key)
  }
  assert.equal(outline.also.length,26)
  assert.ok(outline.also.includes('c6'))
  assert.ok(!reader.includes('id="story-c6"'))
  const reaction=records.get('eth-reaction')
  assert.ok(!reader.includes('id="story-eth-reaction"'))
  assert.deepEqual(stories[edit.shots.findIndex(x=>x.id==='eth')].refs,['eth','eth-reaction'])
  const eth=reader.split('id="story-eth"')[1].split('</section>')[0]
  assert.ok(eth.includes(reaction.sources[0].url)&&eth.includes('Lokshtanov'))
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

test('every caption stands long enough for 150 words a minute',()=>{
  // One interval to settle in each continuous shot, as in the outline.
  for(const [i,{shot,at,card}] of track.entries()){
    const until=track[i+1]?.at??edit.duration
    const settle=Math.max(0,1.5-Math.max(0,at-edit.shots[shot].start))
    assert.ok(script(card).split(/\s+/).length*.4<=until-at-settle+1e-6,card.lines.join(' '))
  }
  // The three about October 6 each have time to settle as well.
  const own=track.filter(({shot})=>['witness','moonrise'].includes(edit.shots[shot].id))
  assert.equal(own.length,3)
  for(const cue of own){
    const until=track[track.indexOf(cue)+1].at
    assert.ok(script(cue.card).split(/\s+/).length*.4+1.5<=until-cue.at+1e-6,cue.card.lines.join(' '))
  }
})

test('leave time to read each detail after its headline',()=>{
  const words=parts=>parts.join(' ').split(/\s+/).length
  for(const [i,{id,start}] of edit.shots.entries()){
    const card=captions[id],next=edit.shots[i+1],end=captions[next?.id]?.at??next?.start??edit.duration
    for(const {lines,detail,detailAt,follow,at=start} of [card,card.follow].filter(Boolean)){
      if(!detail)continue
      const stop=follow?.at??end
      assert.ok(words([...lines,...detail])*.4<=stop-at-1.5+1e-6,id)
      assert.ok(detailAt-at>=words(lines)*.4+.4-1e-6,id)
      assert.ok(stop-detailAt>=words(detail)*.4+1.15-1e-6,id)
    }
  }
})

test('the October running order keeps the original picks and times as scenes move',()=>{
  const choices=readFileSync('research/checks/october-story-options.md','utf8')
  const picks=part=>[...part.matchAll(/^### (\d+) · /gm)].map(m=>Number(m[1]))
  const [film,archive]=choices.split('## Other October stories')
  const selected=[...new Set(edit.shots.map(s=>s.option))].sort((a,b)=>a-b)
  assert.deepEqual(picks(film),selected)
  const all=[...selected,...picks(archive)].sort((a,b)=>a-b)
  assert.deepEqual(all,Array.from({length:48},(_,i)=>i+1))
  const table=[...choices.matchAll(/^\| (\d+):(\d\d) \| (\d+) \| (\d+) \|/gm)]
  assert.deepEqual(table.map(([,m,s,d,p])=>[60*m+Number(s),Number(d),Number(p)]),
    edit.shots.map(s=>[s.start,s.day,s.option]))
})
