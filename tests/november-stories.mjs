import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import edit from '../art/november/cues.json' with {type:'json'}
import guide from '../art/november/guide.json' with {type:'json'}
import outline from '../research/outline/11.json' with {type:'json'}
import catalog from '../research/2026-catalog.json' with {type:'json'}
import {cards,freeze,track} from '../src/november/cards.ts'
import {at,presentation} from '../src/november/timing.ts'
import {departureView} from '../src/november/crossing/index.ts'
import {deskTime,plateMotion} from '../src/november/crossing/office.ts'
import {hit} from '../src/november/crossing/timing.ts'

const script=({lines,detail=[]})=>[...lines.map(s=>s.replace(/^[*+]/,'')),...detail].join(' ')
const sections=id=>track.filter(c=>c.id===id)

test('November screen copy, source jumps and the two print guides follow the same cut',()=>{
  const records=new Map(catalog.records.filter(r=>r.month===11).map(r=>[r.id,r]))
  const reader=readFileSync('november.html','utf8').split('data-sources="'+edit.start+'"')[1]
  const stories=[outline,...outline.beats]
  assert.deepEqual(Object.keys(cards),edit.shots.map(s=>s.id).filter(id=>id!=='riemann'))
  assert.deepEqual(Object.keys(guide),edit.shots.map(s=>s.id))
  assert.equal(stories.length,edit.shots.length)
  assert.equal(outline.seconds,edit.duration)
  const visits=new Set()
  for(const [i,shot] of edit.shots.entries()){
    const {id,option,day,start,hold}=shot, {refs,film,title}=stories[i]
    assert.equal(film.order,i+1)
    assert.equal(film.option,option)
    assert.equal(film.seconds+start,edit.shots[i+1]?.start??edit.duration)
    assert.ok(film.move&&film.sound)
    assert.equal(guide[id].at,hold)
    assert.ok(guide[id].detail&&guide[id].title)
    const record=records.get(refs[0])
    const days=day.split('–').map(Number)
    const date=Number(record.date.slice(-2))
    assert.ok(date>=days[0]&&date<=days.at(-1),id)
    assert.equal(record.title,title)
    assert.ok(record.archive.length&&record.sources.length)
    if(guide[id].source){
      const links=refs.flatMap(key=>records.get(key).sources)
      assert.ok(links.some(link=>link.label===guide[id].source),id)
    }
    assert.ok(reader.includes('id="story-'+record.id+'"><button data-jump="'+(edit.start+start)+'"'),id)
    visits.add(record.id)
    if(id==='riemann'){
      assert.ok(!sections(id)[0].card)
      assert.equal(film.seconds,170)
      assert.ok(film.cues.length>20)
      continue
    }
    const cues=sections(id)
    assert.ok(cues.some(({card})=>days.some(d=>card.stamp.includes('November '+d))),id)
    assert.deepEqual(cues.map(c=>c.start),(film.cues??[{at:0}]).map(c=>start+c.at))
    if(id==='fermat'){
      // The outline’s interactive dial reports both times in hours.
      assert.match(film.line,/264 hours[\s\S]*30 hours/)
      assert.match(script(cards[id]),/11 days[\s\S]*30 hours/)
      continue
    }
    assert.equal(film.line,cues.map(c=>script(c.card)).join('\n'),id)
    assert.equal(film.move,cues.map(c=>c.card.action).join(' '),id)
    for(const [j,cue] of cues.entries()){
      const available=(cues[j+1]?.start??start+film.seconds)-cue.start-(j===0?.8:0)
      assert.ok(script(cue.card).split(/\s+/).length*60<=150*available+1e-6,id)
    }
  }
  assert.equal(visits.size,stories.length)
  for(const key of outline.also){
    assert.ok(!visits.has(key)&&reader.includes(records.get(key).title.replaceAll('&','&amp;')),key)
  }
})

test('Both decisions are revealed on contact, including on a reduced-motion seek',()=>{
  const [investigation,board,left]=sections('departure')
  const [call,security,back]=sections('return')
  assert.equal(investigation.start,at.departure)
  assert.match(script(investigation.card),/suspected Megaspeed/)
  assert.doesNotMatch([investigation,board].map(c=>script(c.card)).join(' '),/resign/i)
  assert.match(script(board.card),/^NVIDIA’s board said CEO Jensen Huang /)
  assert.doesNotMatch(board.card.stamp,/Huang|board/)
  // The brief announcements omit the board’s reasons for its decisions.
  assert.match(guide.departure.source,/Board account/)
  assert.equal(guide.return.source,guide.departure.source)
  assert.match(script(left.card),/resigned/)
  assert.equal(left.start,presentation(hit.unlatch))
  assert.match(script(call.card),/urged NVIDIA to reinstate Jensen Huang/)
  assert.match(script(security.card),/White House/)
  assert.doesNotMatch([call,security].map(c=>script(c.card)).join(' '),/returned as CEO/)
  assert.match(script(back.card),/returned as CEO/)
  assert.equal(back.start,presentation(hit.reseat))
  assert.deepEqual(track.filter(c=>c.contact),[left,back])
  assert.equal(departureView(freeze(investigation.start)).fade,0)
  const desk=departureView(freeze(board.start))
  assert.equal(desk.fade,1)
  assert.equal(plateMotion(desk.desk).reach,0)
  assert.ok(plateMotion(departureView(freeze(left.start)).desk).lift>0)
  assert.ok(!plateMotion(deskTime(freeze(call.start),1)).visible)
  assert.ok(plateMotion(deskTime(freeze(security.start),1)).lift>500)
  assert.ok(plateMotion(deskTime(freeze(back.start),1)).lift<.01)
})

test('The work comparison names both the client’s criterion and the reported rate',()=>{
  assert.match(script(cards.brief),/Claude met client requirements at least as well as freelancers on 41% of test projects/)
  assert.match(cards.brief.action,/freelancer.*Claude.*airport guide.*same brief/i)
  assert.doesNotMatch(script(cards.brief),/99 of 240/)
})

test('The implant demonstration precedes the trial and the arcade has its own controls',()=>{
  const [demo,trial]=sections('link')
  assert.match(script(demo.card),/GTA VI with Neuralink’s brain implant/)
  assert.match(script(trial.card),/FDA authorized Neuralink’s pivotal trial/)
  assert.ok(demo.start<trial.start&&trial.start<at.putt)
  assert.match(guide.link.detail,/gamer with paralysis.*GTA VI.*Neuralink.*trial.*ALS/)
  assert.doesNotMatch(guide.link.detail+guide.putt.detail,/\b(Billy|Ari|Ben)\b/)
  assert.match(script(cards.putt),/caregiver.*Claude.*free arcade.*brother.*minigolf.*two head switches/)
  assert.doesNotMatch(script(cards.putt)+cards.putt.action,/\b(Ari|Ben)\b/)
  assert.match(cards.putt.action,/minigolf/)
})

test('The Kepler signal is only ever a possible planet',()=>{
  assert.match(script(cards.kepler),/^With Codex, two amateur astronomers found a possible planet in old NASA data\.$/)
  assert.match(cards.kepler.action,/still unconfirmed/)
  const {title,detail}=catalog.records.find(r=>r.id==='kepler')
  assert.match(title,/possible planet/)
  assert.match(detail,/SETI Institute.*separate searches.*If a planet.*2\.4 times.*Confirming it could take months or years/)
})

test('Quick headlines identify the subject even with the small date line hidden',()=>{
  for(const [id,subject] of Object.entries({
    voice:/OpenAI.*Codex/,grasp:/NVIDIA.s robot/,apollo:/Mercedes.*robot/,
    hydrogen:/Google.*Gemini 4 Hydrogen/,neon:/Gemini 4 Neon.*Carbon/,
    unforced:/Alpöge and Tristan Buckmaster/,orbit:/FCC.*SpaceX/,
    request:/Claude.*CPU time/,record:/Tidal.*AI-generated/,
    pizza:/agent.*nine pizzas.*bank transfer/,lab:/AI.*chemists/
  }))assert.match(script(cards[id]),subject,id)
})
