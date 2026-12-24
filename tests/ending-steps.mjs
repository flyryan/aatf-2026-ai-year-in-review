import test from 'node:test'
import assert from 'node:assert/strict'
import {begin,share,some} from '../src/ending/steps.ts'

// The landing as it was counted while the film played: 1150 calls, and every
// third only waits for the next strip of a painting. How long it stands ready
// before December ends, or how long the film would halt there.
const calls=1150
function ready(rate,ms){
  let done=0,now=0
  const next=()=>{done++;if(done%3===0)return 'wait';now+=ms;return done<calls?'work':undefined}
  for(let picture=0;done<calls;picture++){now=0;const left=begin-picture/rate;if(left<-60)return left;some(next,left,()=>now);if(done>=calls)return left}
}

test('The landing stands before December ends, on slow screens and slow processors too',()=>{
  assert.ok(ready(60,1.8)>20,'60 pictures a second: '+ready(60,1.8))
  assert.ok(ready(30,1.8)>15,'30 pictures a second, as in a phone that saves power: '+ready(30,1.8))
  assert.ok(ready(30,3.6)>5,'and half as fast: '+ready(30,3.6))
})

test('A picture never gives away more than its share and one step',()=>{
  for(const left of [60,45,15,8,1,0,-1])for(const ms of [.1,1,4,9]){
    let now=0,n=0
    some(()=>{now+=ms;n++;return 'work'},left,()=>now)
    assert.ok(n>=1&&now<share(left)+ms+1e-9,left+' s left, steps of '+ms+' ms: '+now)
  }
  assert.ok(share(begin)<=3&&share(0)<=12,'the film itself needs the rest')
})

test('Who has to wait lets the picture go',()=>{
  let n=0
  some(()=>{n++;return 'wait'},0,()=>0);assert.equal(n,1)
  some(()=>{n++},0,()=>0);assert.equal(n,2)
})
