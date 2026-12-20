import test from 'node:test'
import assert from 'node:assert/strict'
import {postcard} from '../src/october/windmill-cache.ts'

const art=()=>({meadow:{},coast:{},plaster:{}})
function studio(t){
  const queue=[],draws=[],cards=[]
  globalThis.document={createElement(tag){
    assert.equal(tag,'canvas')
    return {getContext(){
      assert.equal(this.width,4)
      assert.equal(this.height,4)
      return {drawImage(...args){draws.push(args)}}
    }}
  }}
  globalThis.requestAnimationFrame=cb=>queue.push(cb)
  t.after(()=>{delete globalThis.document;delete globalThis.requestAnimationFrame})
  const village=postcard(a=>{
    const card={a};cards.push(card);return card
  })
  return {village,draws,cards,queue,next(){for(const cb of queue.splice(0))cb()}}
}

test('the windmill prepares one native-scale corner per frame and only builds once',t=>{
  const {village,draws,cards,queue,next}=studio(t)
  const a=art()
  for(const [i,image] of [a.meadow,a.coast,a.plaster].entries()){
    village.prepare(a)
    assert.equal(draws.length,i+1)
    assert.deepEqual(draws[i],[image,0,0])
    assert.equal(draws[i][0],image)
    assert.equal(cards.length,0)
    assert.equal(queue.length,1)
    next()
  }
  village.prepare(a)
  assert.equal(queue.length,0)
  assert.equal(village.read(a),cards[0])
  assert.equal(cards.length,1)
})

test('a direct seek paints immediately and retires the remaining prep work',t=>{
  const {village,draws,cards,queue,next}=studio(t)
  const a=art(),b=art()
  village.prepare(a)
  assert.equal(village.read(a).a,a)
  next()
  assert.equal(draws.length,1)
  assert.equal(queue.length,0)
  assert.equal(village.read(b).a,b)
  assert.equal(cards.length,2)
})
