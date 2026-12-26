import test from 'node:test'
import assert from 'node:assert/strict'
import {postcard} from '../src/october/windmill-cache.ts'

const seen=[]
globalThis.document={createElement:()=>({getContext:()=>({drawImage:(image,...at)=>seen.push([image,...at])})})}
const art=()=>({meadow:{},coast:{},plaster:{}}),whole=a=>[a.meadow,a.coast,a.plaster].map(image=>[image,0,0])
function studio(){
  const cards=[],log=[],waits=[]
  const village=postcard(function*(a){
    for(const part of ['flowers','day','drifts']){log.push(part);yield}
    const card={a};cards.push(card);return card
  })
  return {village,cards,log,pause:()=>new Promise(go=>waits.push(go)),async next(){for(const go of waits.splice(0))go();await new Promise(setImmediate)}}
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
  const {village,cards,pause,next}=studio(),a=art(),b=art(),ready=village.prepare(a,pause)
  await next()
  const card=village.read(a);assert.equal(card,cards[0])
  for(let i=0;i<8;i++)await next()
  await ready;assert.equal(village.read(a),card);seen.length=0
  village.prepare(b);assert.deepEqual(seen,whole(b));assert.equal(cards.at(-1).a,b)
  assert.equal(village.read(b),cards.at(-1))
})
