import test from 'node:test'
import assert from 'node:assert/strict'
import * as people from '../src/october/people/index.ts'
import {cels} from '../src/october/art.ts'
import {at,ids,current} from '../src/october/timing.ts'
import receipt from '../art/october/people-usage.json' with {type:'json'}

test('Each October social shot declares the exact art to preload, from the tip to the diagnosis',()=>{
  const shots=ids.slice(current(at.tip),current(at.filing))
  assert.equal(shots.length,9)
  assert.equal(shots[shots.indexOf('cornhole')+1],'patient')
  assert.ok(!('scam' in people))
  assert.deepEqual(Object.keys(people.assets),shots)
  for(const id of shots){
    assert.equal(typeof people[id],'function')
    assert.ok(people.assets[id].length)
  }
  const all=[...new Set(Object.values(people.assets).flat())].sort()
  assert.deepEqual(all,cels.filter(k=>k.startsWith('people-')).sort())
  // The unused Singapore painting stays in the original cost receipt.
  const masters=receipt.masters.slice(1).map(master=>master.name.slice('october-'.length))
  assert.deepEqual([...all,'people-coast'].sort(),masters.sort())
})
