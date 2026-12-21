import test from 'node:test'
import assert from 'node:assert/strict'
import {shots,start,at,length,end,still,shotAt} from '../src/november/timing.ts'
import cues from '../art/november/cues.json' with {type:'json'}
import feature from '../art/riemann/edit.json' with {type:'json'}
import flight from '../art/november/flight.json' with {type:'json'}

test('November has one uninterrupted feature between two runs of short stories',()=>{
  assert.equal(start,1172)
  assert.equal(start,cues.start)
  assert.equal(start+end,length)
  assert.equal(end,340)
  assert.equal(shots.length,30)
  assert.deepEqual([...new Set(shots.map(x=>x.option))].sort((a,b)=>a-b),
    [...Array.from({length:25},(_,i)=>i+1),27,33,38])
  assert.equal(at.riemann,106)
  assert.equal(at.unforced-at.riemann,feature.duration)
  assert.equal(at.return-at.departure,222)
  assert.equal(at.neon-at.hydrogen,31)
  assert.equal(at.putt,314)
  assert.equal(flight.cup,323.4)
  assert.equal(flight.pizzas.length,9)
  assert.ok(flight.droplets.at(-1)<end)
})

test('each still belongs to the same shot for a direct seek or an uninterrupted crossing',()=>{
  assert.equal(shots[0].start,0)
  const ids=new Set()
  for(const [i,s] of shots.entries()){
    assert.ok(!ids.has(s.id),s.id)
    ids.add(s.id)
    const last=(shots[i+1]?.start??end)-1/60
    assert.ok(s.hold>0&&s.start+s.hold<=last,s.id)
    for(const t of [s.start,s.start+.25,last]){
      assert.equal(shotAt(t),i)
      assert.equal(still(t),s.start+s.hold)
      assert.equal(shotAt(still(t)),i)
    }
  }
  assert.equal(still(end),at.lab+shots.at(-1).hold)
})
