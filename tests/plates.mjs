import test from 'node:test'
import assert from 'node:assert/strict'
import {ahead,source} from '../src/overture/plates.ts'

function decoder(){
  const jobs=[]
  function load(image){
    const bitmap={closed:false,close(){this.closed=true}}
    return new Promise((resolve,reject)=>jobs.push({image,bitmap,ready:()=>resolve(bitmap),reject}))
  }
  return {load,jobs}
}

test('Art decodes in sequence, stays available through a transition and frees at its end',async()=>{
  const {load,jobs}=decoder(),room={},skunky={}
  const update=ahead([[7,18,room,skunky]],load)
  update(3.99)
  assert.equal(jobs.length,0)
  update(4)
  update(4.1)
  assert.equal(jobs.length,1)
  assert.equal(jobs[0].image,room)
  assert.equal(source(room),room)
  await jobs[0].ready()
  assert.equal(source(room),jobs[0].bitmap)
  update(4.32)
  assert.equal(jobs[1].image,skunky)
  await jobs[1].ready()
  update(17.99)
  assert.equal(source(skunky),jobs[1].bitmap)
  update(18)
  assert.equal(source(skunky),skunky)
  assert.ok(jobs.every(j=>j.bitmap.closed))
})

test('Skipping ahead releases late decodes even when the same plate returns in another shot',async()=>{
  const {load,jobs}=decoder(),desk={}
  const update=ahead([[8,20,desk],[82,93,desk]],load)
  update(5.8)
  update(80)
  await jobs[1].ready()
  await jobs[0].ready()
  assert.equal(source(desk),jobs[1].bitmap)
  assert.ok(jobs[0].bitmap.closed)
  update(6)
  assert.ok(jobs[1].bitmap.closed)
  await jobs[2].ready()
  assert.equal(source(desk),jobs[2].bitmap)
  update(-1)
  assert.equal(source(desk),desk)
  assert.ok(jobs[2].bitmap.closed)
})

test('A direct seek or unsupported decoder falls back to the original image without a retry loop',async()=>{
  const {load,jobs}=decoder(),watch={}
  const update=ahead([[8,15,watch]],load)
  update(7.95)
  update(9)
  assert.equal(jobs.length,0)
  assert.equal(source(watch),watch)
  update(5.01)
  await jobs[0].reject(Error('Unavailable'))
  for(let i=0;i<180;i++)update(5.02+i/60)
  assert.equal(source(watch),watch)
  assert.equal(jobs.length,1)
  update(15.01)
  update(6)
  await jobs[1].ready()
  assert.equal(source(watch),jobs[1].bitmap)
  update(16)
})

test('Two shots that overlap on one plate leave no copy behind',async()=>{
  const {load,jobs}=decoder(),river={},folio={}
  const update=ahead([[10,20,river],[19,30,folio,river]],load)
  for(let t=6;t<19.5;t+=.1){update(t);for(const job of jobs)await job.ready()}
  const copies=jobs.filter(j=>j.image===river).map(j=>j.bitmap)
  assert.deepEqual(copies.map(b=>!!b.closed),[true,false])
  assert.equal(source(river),copies[1])
  // The end of the first shot takes the second one's copy too. It then draws
  // from the loaded picture, which is how these shots have always looked.
  update(20)
  assert.ok(copies[1].closed)
  assert.equal(source(river),river)
  update(25)
  assert.equal(source(river),river)
  update(30)
  assert.ok(jobs.every(j=>j.bitmap.closed))
})
