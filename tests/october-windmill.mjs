import test from 'node:test'
import assert from 'node:assert/strict'
import {postcard} from '../src/october/windmill-cache.ts'

const seen=[]
globalThis.document={createElement:()=>({getContext(){
  // One corner is enough: no larger sheet than that.
  assert.deepEqual([this.width,this.height],[4,4])
  return {drawImage:(image,...at)=>seen.push([image,...at])}
}})}
const art=()=>({meadow:{},coast:{},plaster:{}}),whole=a=>[a.meadow,a.coast,a.plaster].map(image=>[image,0,0])
function studio(){
  const cards=[],log=[],waits=[]
  const village=postcard(function*(a){
    for(const part of ['flowers','day','drifts']){log.push(part);yield}
    const card={a};cards.push(card);return card
  })
  return {village,cards,log,waits,pause:()=>new Promise(go=>waits.push(go)),async next(){for(const go of waits.splice(0))go();await new Promise(setImmediate)}}
}

test('The village is laid out one piece between two pictures, and only once',async()=>{
  const {village,cards,log,pause,next}=studio(),a=art(),ready=village.prepare(a,pause)
  // Each plate first, in full size: Chrome shows the village from the largest copy it has made.
  for(let i=1;i<4;i++){await next();assert.equal(log.length,0);assert.equal(seen.length,i)}
  assert.deepEqual(seen.splice(0),whole(a))
  for(let i=1;i<4;i++){await next();assert.equal(log.length,i);assert.equal(cards.length,0)}
  await next();await ready
  assert.equal(village.read(a),cards[0])
  await village.prepare(a,pause);await village.prepare(a)
  assert.equal(cards.length,1)
})

test('A jump to it gets it at once, and what was begun before does not take its place',async()=>{
  const {village,cards,log,waits,pause,next}=studio(),a=art(),b=art(),ready=village.prepare(a,pause)
  for(let i=0;i<4;i++)await next()
  assert.equal(log.length,1);log.length=0
  const card=village.read(a);assert.equal(card,cards[0]);assert.equal(log.length,3)
  // What was begun stops at its next step.
  await next();await ready
  assert.equal(waits.length,0);assert.equal(log.length,3);assert.equal(cards.length,1);assert.equal(village.read(a),card)
  seen.length=0
  village.prepare(b);assert.deepEqual(seen,whole(b));assert.equal(cards.at(-1).a,b)
  assert.equal(village.read(b),cards.at(-1))
})

test('A second request while it is laid out starts nothing, and waits for the first',async()=>{
  const {village,cards,log,waits,pause,next}=studio(),a=art();seen.length=0
  const first=village.prepare(a,pause);await next()
  let over=false;const second=village.prepare(a,pause).then(()=>{over=true})
  for(let i=0;i<5;i++){assert.equal(waits.length,1);assert.equal(over,false);await next()}
  await next();await first;await second
  assert.equal(seen.length,3);assert.equal(log.length,3);assert.equal(cards.length,1)
})

test('A jump may come at any step',async()=>{
  for(let at=0;at<7;at++){
    const {village,cards,waits,pause,next}=studio(),a=art(),ready=village.prepare(a,pause)
    for(let i=0;i<at;i++)await next()
    const card=village.read(a);await next();await ready
    assert.equal(waits.length,0);assert.equal(cards.length,1);assert.equal(village.read(a),card)
  }
})

test('A preparation that is broken off can begin again',async()=>{
  const {village,cards,pause,next}=studio(),a=art()
  await assert.rejects(village.prepare(a,async()=>{throw Error('stopped')}))
  const again=village.prepare(a,pause);for(let i=0;i<8;i++)await next()
  await again;assert.equal(cards.length,1)
})
