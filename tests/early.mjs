import test from 'node:test'
import assert from 'node:assert/strict'
import {early} from '../src/overture/early.ts'
import {tidy,passed,emptied} from '../src/overture/kept.ts'

// What a scene paints once is made a step a picture before it, and is the same as made at once.
function thing(){
  const log=[]
  const one=early(function*(key){for(let i=0;i<4;i++){log.push(key+i);yield}return {key,all:log.length}},v=>log.push('drops '+v.key))
  return {one,log}
}
test('a step a picture, and nothing is left for the first picture',()=>{
  const {one,log}=thing()
  for(let i=1;i<=4;i++){one.step('a','a');assert.equal(log.length,i)}
  one.step('a','a');const made=one.get('a','a');assert.equal(log.length,4);one.step('a','a');assert.equal(one.get('a','a'),made)
})
test('whoever comes too early gets the rest at once, and whoever jumps in all of it',()=>{
  const {one,log}=thing();one.step('a','a');one.step('a','a');assert.equal(one.get('a','a').all,4);assert.deepEqual(log,['a0','a1','a2','a3'])
  const other=thing();assert.equal(other.one.get('','').all,4)
})
test('another size is made anew, and what was made is let go of',()=>{
  const {one,log}=thing();one.get('a','a');one.step('b','b');assert.deepEqual(log,['a0','a1','a2','a3','drops a','b0'])
  one.clear();log.length=0;one.get('b','b');assert.equal(log.length,4);one.clear();one.clear();assert.deepEqual(log.slice(4),['drops b'])
})
test('it goes with the chapter it is for, and is made again for whoever comes back',()=>{
  const log=[],one=early(function*(){log.push('made');return 1},()=>log.push('dropped'),'june')
  one.get('');tidy(new Set(['june','july']));assert.deepEqual(log,['made'])
  tidy(new Set(['july']));tidy(new Set(['july']));assert.deepEqual(log,['made','dropped'])
  one.get('');assert.deepEqual(log,['made','dropped','made'])
})
test('a chapter is only prepared again if something of it has gone, not if something only rests',()=>{
  const me={},log=[];passed(()=>log.push('rests'),me,'opening');emptied(()=>log.push('goes'),'march')
  const poorer=tidy(new Set(['august']));assert.deepEqual(log,['rests','goes'])
  assert.ok(poorer.has('march'));assert.ok(!poorer.has('opening'));assert.ok(!tidy(new Set(['march'])).has('march'))
})
