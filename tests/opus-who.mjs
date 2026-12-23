import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
import {writers,languages,straight,bent} from '../src/breakdown/who.ts'

const who=JSON.parse(readFileSync('public/opus/room/who.json','utf8')),town=writers(who)
const lines=JSON.parse(readFileSync('art/opus/lines.json','utf8'))
const scan=tile=>readFileSync(`public/opus/writing-${tile}.webp`)
const placed=Object.entries(who.tiles).flatMap(([tile,{boxes}])=>boxes.map(b=>{
  const [x,y,w,h,rot,middle,half]=b.slice(1).map(v=>v/1e4)
  return{tile,id:who.lines[b[0]].id,x,y,w,h,rot,middle,half}
}))
// A point of a placed line: along it from -.5 to .5, on the middle of its letters.
const on=(o,along)=>bent(o.tile,o.x+along*o.w*Math.cos(o.rot)-o.middle*Math.sin(o.rot),o.y+along*o.w*Math.sin(o.rot)+o.middle*Math.cos(o.rot))
const fract=v=>v-Math.floor(v)

test('The boxes belong to the published scans',()=>{
  assert.deepEqual(Object.keys(who.tiles).sort(),['hill','home','moon','roof','tree','water'])
  for(const [tile,{scan:sum}] of Object.entries(who.tiles))
    assert.equal(createHash('sha256').update(scan(tile)).digest('hex').slice(0,16),sum,tile+' changed: run node tools/opus/writing.mjs --layout')
})
test('Every placed line is found at its own centre and along its length',()=>{
  for(const o of placed)for(const along of [0,-.4,-.2,.2,.4]){
    const [u,v]=on(o,along)
    if(o.tile==='moon'&&Math.hypot(u-.5,v-.5)>.48)continue
    assert.equal(town.at(o.tile,fract(u),fract(v))?.id,o.id,`${o.tile} ${o.id} at ${along}`)
  }
})
test('A line that runs over an edge is one line on both sides of it',()=>{
  let sides=0
  for(const o of placed.filter(o=>o.tile!=='moon'))for(const end of [-.45,.45]){
    const [u,v]=on(o,end)
    if(u>0&&u<1&&v>0&&v<1)continue
    sides++
    assert.equal(town.at(o.tile,fract(u),fract(v))?.id,o.id,o.id+' at '+end)
    // The box comes back on the side the question was asked from.
    const b=town.box(o.tile,o.id,fract(u),fract(v))
    assert.ok(Math.abs(b.x-fract(u))<=b.w/2+.01&&Math.abs(b.y-fract(v))<=b.h/2+.01,o.id)
  }
  assert.ok(sides>50,sides+' ends lie past a side')
  // Between the top and bottom edges it is tall letters that cross.
  const over=placed.filter(o=>o.tile!=='moon'&&(o.y-o.h/2<0||o.y+o.h/2>1))
  assert.ok(over.length>10,over.length+' boxes cross the top or bottom')
  for(const o of over){
    const v=o.y-o.h/2<0?o.y-o.h/2+.001:o.y+o.h/2-.001,b=town.box(o.tile,o.id,fract(o.x),fract(v))
    assert.ok(Math.abs(b.y-fract(v))<=b.h/2+.02,o.id)
  }
})
test('A box holds its whole line',()=>{
  for(const o of placed){
    const [u,v]=on(o,0),b=town.box(o.tile,o.id,u,v)
    for(const along of [-.45,0,.45]){
      const [x,y]=on(o,along),dx=x-b.x,dy=y-b.y,c=Math.cos(b.rot),s=Math.sin(b.rot)
      assert.ok(Math.abs(dx*c+dy*s)<b.w/2+.002&&Math.abs(dy*c-dx*s)<b.h/2+.002,o.tile+' '+o.id)
    }
    assert.ok(b.w<=1.05&&b.h<.15,`${o.tile} ${o.id} ${b.w} ${b.h}`)
  }
  assert.equal(town.box('hill','moon-cow',.5,.5),undefined)
  assert.equal(town.at('moon',.02,.02),undefined)
})
test('Bending a point and straightening it again comes back to it',()=>{
  for(const tile of ['water','moon','hill'])for(let i=0;i<200;i++){
    const u=.2+.6*fract(i*.618),v=.2+.6*fract(i*.414),[a,b]=straight(tile,...bent(tile,u,v))
    assert.ok(Math.hypot(a-u,b-v)<1e-6,tile)
  }
})
test('The letters are where the boxes say, on the published pictures',async()=>{
  for(const [tile,{row}] of Object.entries(who.tiles)){
    const {data,info}=await sharp(scan(tile)).greyscale().raw().toBuffer({resolveWithObject:true}),n=info.width
    const ink=(u,v)=>1-data[(Math.floor(fract(v)*n)*n+Math.floor(fract(u)*n))*info.channels]/255
    let inside=0,between=0
    for(const o of placed.filter(o=>o.tile===tile))for(let i=0;i<200;i++){
      const beside=d=>ink(...on({...o,middle:o.middle+d},i/200-.5))
      inside+=beside(0);between+=(beside(-row/2e4)+beside(row/2e4))/2
    }
    assert.ok(inside/between>1.7,`${tile}: ${(inside/between).toFixed(2)} times the ink between the rows`)
  }
})
test('Every line, writer and link is the checked one, and is credited in Sources',()=>{
  const known=new Map(lines.map(l=>[l.id,l])),page=readFileSync('december.html','utf8'),from=page.indexOf('id="story-opus"')
  const story=page.slice(from,page.indexOf('</section>',from)).replaceAll('&amp;','&').replaceAll('&#39;',"'")
  const inked=readFileSync('art/opus/writing-sources.txt','utf8').split(/[|/\n]/).map(s=>s.trim())
  const seen=new Set(placed.map(o=>o.id))
  assert.equal(new Set(who.lines.map(l=>l.id)).size,who.lines.length)
  for(const l of who.lines){
    const k=known.get(l.id)
    assert.ok(k,l.id)
    assert.deepEqual([l.text,l.lang,l.dir??'ltr',l.author,l.title,l.year,l.source],[k.text,k.lang,k.dir,k.author,k.work,k.year,k.source])
    assert.ok(seen.has(l.id),l.id+' is in no scan')
    assert.ok(l.author&&l.title&&l.year,l.id)
    assert.match(l.source,/^https:\/\//)
    assert.ok(inked.includes(l.text),l.id+' is missing from writing-sources.txt')
    assert.ok(story.includes('href="'+l.source+'"'),l.id+' has no link in Sources')
  }
})
test('Every language has a name, and every line that isn’t in English says what it means',()=>{
  const codes=new Set(lines.map(l=>l.lang))
  assert.equal(codes.size,28)
  assert.deepEqual(Object.keys(languages).sort(),[...codes].sort())
  assert.equal(new Set(Object.values(languages)).size,28)
  for(const l of who.lines)assert.equal(!!l.english,l.lang!=='en',l.id)
  const [u,v]=on(placed.find(o=>o.id==='home-hafez'),0),hit=town.at('home',fract(u),fract(v))
  assert.equal(hit.language,'Persian');assert.equal(hit.dir,'rtl')
})
