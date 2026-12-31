import test from 'node:test'
import assert from 'node:assert/strict'
import {ahead,cut,keep,source} from '../src/overture/plates.ts'

const ears={webglcontextlost:[],webglcontextrestored:[]},tell=k=>ears[k].forEach(f=>f({preventDefault(){}}))
const lost=()=>tell('webglcontextlost'),back=()=>tell('webglcontextrestored')
let canvases=0
globalThis.document={createElement(){canvases++;return {getContext(){},addEventListener:(k,f)=>ears[k].push(f)}}}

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

test('Outside Safari a painting that is cut into strips is prepared like any other',async()=>{
  const {load,jobs}=decoder(),train={}
  assert.equal(cut(train),train)
  const update=ahead([[7,18,train]],load)
  update(9)
  assert.equal(jobs.length,0);assert.equal(source(train),train)
  update(4);await jobs[0].ready()
  assert.equal(source(train),jobs[0].bitmap)
  update(18)
  assert.ok(jobs[0].bitmap.closed)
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
test('A picture that is kept stays ready where one shot hands over to the next',async()=>{
  const {load,jobs}=decoder(),river=keep({}),folio={}
  const update=ahead([[10,20,river],[19,30,folio,river]],load)
  for(let t=6;t<19.5;t+=.1){update(t);for(const job of jobs)await job.ready()}
  const copies=jobs.filter(j=>j.image===river).map(j=>j.bitmap)
  assert.deepEqual(copies.map(b=>!!b.closed),[true,false])
  assert.equal(source(river),copies[1])
  // The end of the first shot leaves the second one its copy. Without it Safari unpacks
  // October's sky again in the middle of the move, for 60 to 90 milliseconds.
  update(20)
  assert.equal(copies[1].closed,false)
  assert.equal(source(river),copies[1])
  update(25)
  assert.equal(source(river),copies[1])
  update(30)
  assert.equal(source(river),river)
  assert.ok(jobs.every(j=>j.bitmap.closed))
})

test('After a lost graphics process every scene draws from its files at once',async()=>{
  const {load,jobs}=decoder(),room={},yard={},lamp={}
  const june=ahead([[7,18,room,yard]],load),july=ahead([[7,18,lamp]],load)
  june(4);july(4);june(4.4)
  await jobs[0].ready();await jobs[1].ready()
  assert.equal(source(room),jobs[0].bitmap);assert.equal(source(lamp),jobs[1].bitmap)
  lost()
  // Also while paused, when nobody asks for the next pictures.
  assert.equal(source(room),room);assert.equal(source(lamp),lamp)
  // The yard was still being unpacked, by the process that is gone.
  await jobs[2].ready()
  assert.equal(source(yard),yard)
  june(5);july(5);await new Promise(setImmediate)
  assert.equal(jobs.length,3)
  assert.ok(jobs.every(j=>j.bitmap.closed))
  back()
  june(5.1);june(5.2);july(5.2)
  assert.equal(jobs.length,6)
  for(const job of jobs.slice(3))await job.ready()
  assert.equal(source(room),jobs[3].bitmap);assert.equal(source(yard),jobs[4].bitmap);assert.equal(source(lamp),jobs[5].bitmap)
  june(18);july(18)
  assert.ok(jobs.every(j=>j.bitmap.closed))
})

test('A loss in the middle of a shot leaves the files in place until its end',async()=>{
  const {load,jobs}=decoder(),moon={},next={}
  const update=ahead([[7,18,moon],[17,30,next]],load)
  update(4);await jobs[0].ready()
  update(9);lost();back()
  for(let t=9;t<13.9;t+=.1){update(t);assert.equal(source(moon),moon)}
  assert.equal(jobs.length,1)
  update(14.2);await jobs[1].ready()
  assert.equal(source(next),jobs[1].bitmap)
  update(30)
  assert.ok(jobs.every(j=>j.bitmap.closed))
})

test('One canvas listens for all reels, however many there are',()=>{
  const before=ears.webglcontextlost.length
  for(let i=0;i<50;i++)ahead([[7,18,{}]],decoder().load)
  assert.equal(canvases,1)
  assert.equal(ears.webglcontextlost.length,before)
  assert.equal(ears.webglcontextrestored.length,1)
})

test('Chrome unpacks from the file and falls back to the picture, everybody else keeps the picture',async()=>{
  const own={vendor:Object.getOwnPropertyDescriptor(Navigator.prototype,'vendor'),fetch:globalThis.fetch,make:globalThis.createImageBitmap}
  const image={src:'desk.webp',currentSrc:'desk.webp'},options={resizeWidth:9},made=[],asked=[]
  globalThis.createImageBitmap=async(from,how)=>(made.push([from,how]),{from})
  let reply=async()=>({ok:true,blob:async()=>'bytes'})
  globalThis.fetch=async url=>(asked.push(url),reply())
  const by=vendor=>{Object.defineProperty(Navigator.prototype,'vendor',{value:vendor,configurable:true});return import('../src/overture/plates.ts?'+encodeURIComponent(vendor))}
  try{
    for(const vendor of ['Apple Computer, Inc.','']){
      const {unpack}=await by(vendor)
      assert.equal((await unpack(image,options)).from,image);assert.deepEqual(asked,[])
    }
    const {unpack}=await by('Google Inc.')
    assert.equal((await unpack(image,options)).from,'bytes');assert.deepEqual(asked,['desk.webp']);assert.equal(made.at(-1)[1],options)
    reply=async()=>({ok:false});assert.equal((await unpack(image)).from,image)
    reply=async()=>{throw Error('offline')};assert.equal((await unpack(image)).from,image)
  }finally{
    globalThis.fetch=own.fetch;globalThis.createImageBitmap=own.make
    if(own.vendor)Object.defineProperty(Navigator.prototype,'vendor',own.vendor);else delete Navigator.prototype.vendor
  }
})
