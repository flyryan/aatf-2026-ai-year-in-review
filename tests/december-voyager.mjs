import {test} from 'node:test'
import assert from 'node:assert/strict'
import {distance,pickup,star,expansion,join,produced,go,finish,span} from '../src/december/departure.ts'

test('Astra strips run at the reported lower bound and hand one star to the sky',()=>{
  for(let i=0;i<120;i++){
    const t=4.41+i*.029
    const v=fast=>distance(t+.016,fast)-distance(t,fast)
    assert.ok(Math.abs(v(true)/v(false)-1.3)<1e-10)
  }
  assert.equal(star(pickup).x,distance(pickup,true))
  assert.equal(star(pickup).y,132)
  for(const key of ['x','y'])assert.ok(Math.abs(star(join)[key])<1e-9)
})
test('both token gauges start together and finish 30 percent apart with time to compare them',()=>{
  assert.equal(produced(go,true),0);assert.equal(produced(go,false),0)
  for(let t=go+.1;t<finish+1;t+=.1)assert.ok(Math.abs(produced(t,true)/produced(t,false)-1.3)<1e-9)
  assert.equal(produced(finish,true),span)
  assert.ok(pickup-finish>1.2)
})
test('galaxy centres separate at an increasing rate',()=>{
  let prev=0
  assert.equal(expansion(0),1)
  for(let i=1;i<385;i++){
    const diff=expansion(i/60)-expansion((i-1)/60)
    assert.ok(diff>prev);prev=diff
  }
})
