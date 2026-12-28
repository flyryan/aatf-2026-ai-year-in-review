import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {edition} from '../src/overture/moment/story.ts'
import {size} from '../src/overture/moment/still.ts'
import {file,link,second} from '../src/overture/moment/index.ts'

const html=readFileSync('december.html','utf8')
const months=['Opening','January','February','March','April','May','June','July','August','September','October','November','December'].map(name=>({name}))

test('every edition that Sources names is said in words',()=>{
  assert.equal(edition('AATF · Jun 19',months),'June 19')
  assert.equal(edition('AATF · Oct 27 (2)',months),'October 27 (2)')
  assert.equal(edition('AATF · May 12 · Social',months),'May 12, Social')
  for(const other of ['ENPIRE’s pin test','AATF','AATF · today','June 10 report'])assert.equal(edition(other,months),undefined,other)
  // Whatever leads to the paper has a day in its words, and the same day in its address.
  let count=0
  for(const [,date,label] of html.matchAll(/<a [^>]*href="https:\/\/news\.aatf\.ai\/\?date=2026-(\d\d-\d\d)[^"]*"[^>]*>([^<]*)<\/a>/g)){
    const said=edition(label,months);if(!said)continue
    const [month,day]=date.split('-').map(Number);count++
    assert.ok(said.startsWith(months[month].name+' '+day),label+' leads to '+date)
  }
  assert.ok(count>170)
})

test('a link never leads to before the picture that somebody shares',()=>{
  const at={origin:'https://2026.aatf.ai',pathname:'/'}
  assert.equal(link(478,at),'https://2026.aatf.ai/#t=478')
  assert.equal(link(808+1/3,at),'https://2026.aatf.ai/#t=808.34')
  for(let t=0;t<2310;t+=.7131){const s=second(t);assert.ok(s>=t-1e-6&&s<t+.0101);assert.equal(String(s).replace(/^\d+\.?/,'').length<=2,true,String(s))}
  assert.equal(file(1318.4),'AATF 2026 AI Year in Review 21.58.jpg')
})

test('a saved picture has the shape of the window and fits the device',()=>{
  assert.deepEqual(size(1920,1080,1,false),[3840,2160]);assert.deepEqual(size(1440,900,2,false),[3456,2160])
  // An iPad and a phone: every dot of their screens, upright and wide.
  assert.deepEqual(size(1376,970,2,true),[2752,1940]);assert.deepEqual(size(390,844,3,true),[1170,2532]);assert.deepEqual(size(844,390,3,true),[2532,1170])
  for(let w=320;w<2600;w+=37)for(let h=320;h<1500;h+=41)for(const touch of [true,false]){
    const [W,H]=size(w,h,2,touch)
    assert.ok(Math.max(W,H)<=3841&&Math.min(W,H)<=2161&&W>=w&&H>=h-1,[w,h,W,H].join())
    assert.ok(Math.abs(W/H-w/h)<.01*w/h);assert.equal(W/H<1.01,w/h<1.01)
  }
})
