import {test} from 'node:test'
import assert from 'node:assert/strict'
import {exposures,prints} from '../src/astra/exposures.ts'
import {hits,duration} from '../src/astra/cues.ts'
import {pull} from '../src/astra/roller.ts'

test('The reel recaps six shots from the drop, carillon, train, harp and two whale phrases',()=>{
  const cuts=[hits.reply.at(-1),hits.bells[0],hits.train[0],hits.harp[0],hits.breach[0],hits.song[0],pull]
  assert.equal(prints.length,cuts.length-1)
  prints.forEach((t,i)=>assert(cuts[i]<t&&t<cuts[i+1]))
})

test('Reduced motion never advances a camera during a dissolve or skips a transition',()=>{
  let before=exposures(0)
  const shots=new Set()
  for(let i=0;i<=duration*60;i++){
    const {a,b,blend}=exposures(i/60)
    assert(a<=b&&b<duration&&blend>=0&&blend<=1)
    assert(b>=before.b)
    assert(a===before.a||a===before.b)
    if(b===before.b)assert(blend>=before.blend&&blend-before.blend<.04)
    else{
      assert.equal(before.blend,1)
      assert(blend<.01)
    }
    if(a===b)shots.add(a)
    before={a,b,blend}
  }
  assert.equal(shots.size,24)
  assert(before.a>pull&&before.blend===1)
})
