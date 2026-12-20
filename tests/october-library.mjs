import test from 'node:test'
import assert from 'node:assert/strict'
import {folders,papers,current,manuscript} from '../src/october/catalogue.ts'
import {room} from '../src/october/studio.ts'

test('the release counts individual manuscripts inside the numbered October 6 folders',()=>{
  assert.deepEqual(folders.slice(0,3),[['001',1],['002',3],['003',3]])
  assert.equal(folders.length,372)
  assert.equal(papers.length,722)
  assert.equal(new Set(papers.map(p=>p.seed)).size,722)
  assert.equal(folders.at(-1)[0],'377')
  const skip=Array.from({length:377},(_,i)=>i+1).filter(n=>!folders.some(([id])=>+id===n))
  assert.deepEqual(skip,[45,61,70,123,163])
  assert.deepEqual([1,2,3,4].map(k=>folders.filter(([,n])=>n===k).length),[205,96,36,13])
})
test('each paper rises into the skylight, independent of the route taken to the frame',()=>{
  const visible=new Set()
  for(let i=0;i<150;i++){
    const t=15.74+i/25
    const origin=current(0,t)
    assert.ok(Math.abs(origin.x-774.8)<.2&&Math.abs(origin.y-669.7)<.2)
    for(const p of papers){
      const pos=manuscript(p,t)
      if(pos.alpha<.1)continue
      assert.ok(Number.isFinite(pos.x+pos.y+pos.z))
      assert.ok(pos.x>182&&pos.x<900&&pos.y<743)
      visible.add(p.seed)
    }
  }
  assert.equal(visible.size,722)
})
test('the lamp and folder stay on the same desk and clear the controls on wide and narrow screens',()=>{
  for(const [w,h] of [[320,780],[412,884],[740,822],[960,810],[1920,1080],[2060,768]]){
    const f=room(w,h,596,434,667,539,1.078,.69,.51,.633)
    const fraction=(x,y)=>[(x-f.left)/f.width,(y-f.top)/f.width*w/h]
    const [x,y]=fraction(593,638)
    assert.ok(x>.44&&x<.93&&y<.9)
    const [face,forehead]=fraction(689,224)
    assert.ok(face<.89&&forehead>(w/h<1.12?.39:.1))
  }
})
