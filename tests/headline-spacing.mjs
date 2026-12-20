import test from 'node:test'
import assert from 'node:assert/strict'
import {headlines,shadeDepth,beat} from '../src/september/headline.ts'
import {cuts,end} from '../src/october/timing.ts'
import {cuts as september,end as septemberEnd,at} from '../src/september/timing.ts'

test('successive headlines leave a beat of uninterrupted picture, including chapter joins',()=>{
  for(const [starts,stop,carry] of [[september,septemberEnd,.404],[cuts,end,.34]]){
    const period=i=>starts===september||i===0?beat:.4
    const frame=(t,i)=>headlines(t,starts[i],starts[i+1],period(i),i?0:carry)
    assert.equal(frame(0,0).outgoing,1)
    for(let t=carry;t<=carry+beat;t+=1/120)assert.deepEqual(frame(t,0),{incoming:0,outgoing:0})
    assert.equal(frame(1.2,0).incoming,1)
    for(const [i,cut] of starts.entries()){
      if(starts===september&&[at.navier,at.audio].includes(cut))continue
      assert.equal(frame((cut+(starts[i+1]??stop))/2,i).incoming,1)
      if(!i)continue
      for(let t=-period(i)/2+.0001;t<period(i)/2;t+=1/120){
        assert.equal(frame(cut+t,t<0?i-1:i).incoming,0,'fade at '+(cut+t))
      }
    }
    assert.equal(frame(starts.at(-1)+6,starts.length-1).incoming,1)
  }
})

test('a tall chart can give way to a short mobile headline without exposing the background',()=>{
  const from=7,h=844
  const stop=t=>t<from?shadeDepth(h,t,0,from,346,()=>152,false)
    :shadeDepth(h,t,from,14,152,()=>346,false)
  let prior=stop(6)
  for(let i=1;i<=120;i++){
    const depth=stop(6+i/60)
    assert.ok(depth<=prior&&prior-depth<3)
    prior=depth
  }
  assert.equal(stop(6),shadeDepth(h,0,0,5,152,()=>346,false))
  assert.equal(stop(8),shadeDepth(h,0,0,5,152,()=>346,true))
})
