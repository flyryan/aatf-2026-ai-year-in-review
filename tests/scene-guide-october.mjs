import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {overlap,stageTime} from '../src/october/timing.ts'
import {center,timeFor} from '../src/october/ribbons.ts'
import {feedback,merge,pin,position,sceneAt} from '../tools/scene-guide/notes.mjs'

const read=name=>JSON.parse(readFileSync(new URL('../art/october/'+name+'.json',import.meta.url)))
const {shots,duration}=read('cues'),descriptions=read('guide')

test('October’s 30 guide entries have distinct titles and show frames clear of adjacent shots',()=>{
  assert.equal(shots.length,30)
  assert.deepEqual(Object.keys(descriptions),shots.map(s=>s.id))
  assert.equal(new Set(Object.values(descriptions).map(d=>d.title)).size,shots.length)
  for(const [i,{id,start}] of shots.entries()){
    const {at,title,detail}=descriptions[id],end=shots[i+1]?.start??duration
    assert.ok(title.trim()&&detail.trim(),id)
    assert.ok(at>overlap[i]&&start+at<end-(overlap[i+1]??0),id)
  }
})

test('The ten lights look back to August 1 before the October 6 release',()=>{
  assert.equal(descriptions.library.date,'Aug 1')
  assert.match(read('captions').library.stamp,/^August 1 /)
  assert.equal(descriptions.deluge.date,undefined)
  assert.equal(shots.find(s=>s.id==='deluge').day,6)
})

test('The printed cut groups all 30 scenes and references the comparisons used in the film',()=>{
  const pages=Object.values(descriptions).flatMap((row,i)=>row.section?[i]:[])
  assert.deepEqual(pages,[0,5,10,15,20,25])
  assert.equal(descriptions.eth.date,'Oct 26 & 29')
  const {records}=JSON.parse(readFileSync(new URL('../research/2026-catalog.json',import.meta.url)))
  const urls=Object.fromEntries(records.filter(r=>r.month===10)
    .flatMap(r=>r.sources.map(({label,url})=>[label,url])))
  assert.match(urls[descriptions.storm.source],/Verification_2026\.pdf#page=2$/)
  assert.match(urls[descriptions.php.source],/^https:\/\/aws\.amazon\.com\//)
  assert.match(urls[descriptions.diagnosis.source],/sm\.pdf#page=45$/)
  assert.match(urls[descriptions.eth.source],/^https:\/\/www\.wired\.com\//)
})

const guide={title:'October 2026',format:'Landscape',cut:'new',duration:duration*1000,
  scenes:shots.map(({id,start},i)=>({id,number:i+1,...descriptions[id],
    start:start*1000,end:1000*(shots[i+1]?.start??duration)}))}

test('Earlier bookmark notes play from the matching moment in ETH and retain their original metadata',()=>{
  const original=Object.freeze({id:'ribbons',cut:'old',updated:1,scene:'bookmarks',number:26,
    title:'Fifty papers to revisit',time:195345,offset:2345,text:'Check this ribbon.',deleted:false})
  const beginning=position(guide,{...original,time:193000,offset:0})
  assert.equal(beginning,247000)
  // The quote leads the bookmarks by a beat. Preserve old notes at the
  // beginning of the first ribbon's movement, even when copy is retimed.
  const first=stageTime(shots.findIndex(s=>s.id==='eth'),beginning/1000)
  assert.ok(first<=timeFor(center) && timeFor(center)-first<.5)
  assert.ok(beginning>=1000*read('captions').eth.follow.at)
  assert.equal(position(guide,original),249345)
  assert.equal(sceneAt(guide.scenes,position(guide,original)).id,'eth')
  assert.equal(position(guide,{...original,offset:11000}),256999)
  const current=pin(guide,249.345)
  assert.equal(current.scene,'eth')
  assert.equal(current.offset,15345)
  assert.equal(position(guide,current),249345)
  assert.equal(position(guide,{...current,cut:'old',offset:2345}),236345)
  const [edit]=merge([original],[{...original,updated:2,text:'Edited.'}])
  assert.deepEqual(edit,{...original,updated:2,text:'Edited.'})
  assert.equal(position(guide,edit),249345)
  assert.match(feedback(guide,[edit]),/\[3:15.345\] Scene 26 · Fifty papers to revisit · \+0:02.345 · Earlier cut old\nEdited\./)
})

test('A note on the retired scam scene stays readable without a jump to unrelated footage',()=>{
  const note={id:'phone',cut:'old',updated:1,scene:'scam',number:15,
    title:'A scam warning on the phone',time:108654,offset:3654,text:'Original note.'}
  assert.equal(position(guide,note),null)
  assert.match(feedback(guide,merge([note])),/\[1:48.654\] Scene 15 · A scam warning on the phone · \+0:03.654 · Earlier cut old\nOriginal note\./)
})
