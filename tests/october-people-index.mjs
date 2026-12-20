import test from 'node:test'
import assert from 'node:assert/strict'
import * as people from '../src/october/people/index.ts'
import cues from '../art/october/cues.json' with {type:'json'}
import receipt from '../art/october/people-usage.json' with {type:'json'}

test('Each October social shot declares the exact art to preload, omitting the study and Tao',()=>{
  const shots=cues.shots.filter(({id,start})=>start>=63&&start<146&&id!=='tao')
  assert.equal(shots.length,10)
  assert.deepEqual(Object.keys(people.assets),shots.map(shot=>shot.id))
  for(const {id} of shots){
    assert.equal(typeof people[id],'function')
    assert.ok(people.assets[id].length)
  }
  const all=Object.values(people.assets).flat()
  const masters=receipt.masters.slice(1).map(master=>master.name.slice('october-'.length))
  assert.deepEqual([...new Set(all)].sort(),masters.sort())
})
