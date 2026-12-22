import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {clock,feedback,merge,pin,position} from '../tools/scene-guide/notes.mjs'
import {project,receiver} from '../tools/scene-guide/receiver.mjs'
import {printFields} from '../tools/scene-guide/sections.mjs'

const guide={title:'October 2026',format:'Landscape',cut:'abc',duration:18000,scenes:[
  {id:'launch',number:1,title:'Launch',start:0,end:13000},
  {id:'orbit',number:2,title:'Orbit',start:13000,end:18000}
]}
const note={...pin(guide,13.572),id:'one',updated:10,text:'Hold this frame.'}

test('December and November can receive private notes at the same time',()=>{
  const dir=mkdtempSync(join(tmpdir(),'guide-pair-'))
  try{
    const before=project('november',dir),next=project('december',dir)
    assert.equal(before.port,48326)
    assert.notEqual(next.port,before.port)
    assert.notEqual(next.key,before.key)
    assert.notEqual(next.path,before.path)
    assert.equal(project('december',dir).port,next.port)
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('Scene times print exact downbeats and keep millisecond precision on notes',()=>{
  assert.equal(clock(62000),'1:02')
  assert.equal(clock(62400),'1:02.4')
  assert.equal(clock(10010),'0:10.01')
  assert.equal(clock(187200,true),'3:07.200')
  const part={...guide,scenes:[{...guide.scenes[0],end:6400},{...guide.scenes[1],start:6400}]}
  assert.equal(pin(part,6.399).scene,'launch')
  assert.equal(pin(part,6.399998).scene,'orbit')
  assert.equal(pin(part,6.39999).scene,'launch')
  assert.deepEqual([pin(part,6.4).scene,pin(part,6.4).offset],['orbit',0])
})

test('The October scene guide covers each shot and the poster comes from that shot',()=>{
  const read=file=>JSON.parse(readFileSync(new URL('../art/october/'+file+'.json',import.meta.url)))
  const {shots,duration}=read('cues'), details=read('guide')
  assert.deepEqual(Object.keys(details),shots.map(s=>s.id))
  for(const [i,s] of shots.entries()){
    const {title,at,detail}=details[s.id]
    assert.ok(title&&detail&&at>=0&&at<(shots[i+1]?.start??duration)-s.start,s.id)
  }
})

test('November can print the embedded Riemann scene without a regular headline card',()=>{
  const {shots}=JSON.parse(readFileSync(new URL('../art/november/cues.json',import.meta.url)))
  const unheaded=Object.fromEntries(shots.map(({id})=>[id,{}]))
  const cards=Object.fromEntries(shots.filter(s=>s.id!=='riemann').map(({id})=>[id,{}]))
  const fields=printFields('November',shots,unheaded,cards)
  const pages=[]
  for(const [i,shot] of shots.entries()){
    if(fields[i].section)pages.push({heading:fields[i].section,ids:[]})
    pages.at(-1).ids.push(shot.id)
  }
  assert.ok(pages.every(page=>page.ids.length>=3&&page.ids.length<=4))
  assert.equal(pages.find(page=>page.ids.includes('riemann')).heading,'November 18–21')
  assert.equal(fields[shots.findIndex(s=>s.id==='riemann')].poem,undefined)
})

test('Printing keeps October’s authored page breaks and quotation',()=>{
  const read=file=>JSON.parse(readFileSync(new URL('../art/october/'+file+'.json',import.meta.url)))
  const {shots}=read('cues'), guide=read('guide'), cards=read('captions')
  const fields=printFields('October',shots,guide,cards)
  assert.deepEqual(fields,shots.map(({id})=>({section:guide[id].section,poem:cards[id].poem})))
  assert.ok(fields.some(row=>row.poem?.length))
})

test('Notes keep both their original playhead and the offset within the right scene',()=>{
  assert.equal(pin(guide,12.9999).scene,'launch')
  assert.equal(pin(guide,13).scene,'orbit')
  assert.equal(pin(guide,13).offset,0)
  assert.equal(pin(guide,19).time,18000)
  assert.equal(note.offset,572)
  assert.equal(position(guide,note),13572)
  const recut={...guide,cut:'xyz',scenes:[{...guide.scenes[1],start:16000}]}
  assert.equal(position(recut,note),16572)
  assert.equal(position(recut,{...note,offset:4000}),17999)
  assert.equal(position(recut,{...note,scene:'removed'}),null)
  assert.match(feedback(recut,[note]),/\[0:13.572\] Scene 02 · Orbit · \+0:00.572 · Earlier cut abc/)
})

test('Merged feedback is chronological and stale tabs cannot bring back deleted text',()=>{
  const early={...note,...pin(guide,1.401),id:'two',text:'Earlier.\nSecond line.'}
  const edit={...note,updated:11,text:'Revised.'}
  const removed={...edit,updated:12,deleted:true}
  const visible=merge([edit,early],[note])
  assert.deepEqual(visible.map(n=>n.id),['two','one'])
  assert.equal(visible[1].text,'Revised.')
  const saved=merge([removed],visible,[note])
  assert.equal(saved[1].text,'')
  assert.doesNotMatch(feedback(guide,saved),/Orbit|Revised|Hold this/)
  assert.match(feedback(guide,saved),/Earlier\.\nSecond line\./)
  assert.throws(()=>merge([{...note,text:'  '}]))
  assert.throws(()=>merge([{...note,time:1}]))
  assert.throws(()=>merge([{...note,text:'a'.repeat(12001)}]))
})

test('Only the authorized local guide can save or read the review file',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'review-test-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  assert.throws(()=>project('../other',dir))
  const target=project('private',dir)
  assert.equal(project('private',dir).key,target.key)
  const server=receiver(target)
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const url='http://127.0.0.1:'+server.address().port+target.url
  const post=(data,headers={})=>fetch(url,{method:'POST',body:JSON.stringify(data),
    headers:{Origin:'null','Content-Type':'application/json','X-Guide-Key':target.key,...headers}})
  assert.equal((await post([note],{Origin:'https://example.org'})).status,403)
  assert.equal((await post([],{ 'X-Guide-Key':'no' })).status,403)
  assert.equal((await post([{}])).status,400)
  assert.equal((await post({})).status,400)
  assert.deepEqual(await (await post([])).json(),[])
  assert.ok(!existsSync(target.path))
  const second={...note,id:'second'}
  const replies=await Promise.all([post([note]),post([second])])
  assert.ok(replies.every(r=>r.ok))
  assert.deepEqual(JSON.parse(readFileSync(target.path)),merge([note,second]))
  await post([{...note,updated:12,deleted:true}])
  assert.deepEqual(await (await post([note])).json(),merge([second,{...note,updated:12,deleted:true}]))
  writeFileSync(target.path,'incomplete')
  assert.equal((await post([note])).status,500)
  assert.equal(readFileSync(target.path,'utf8'),'incomplete')
})
