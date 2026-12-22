import test from 'node:test'
import assert from 'node:assert/strict'
import {guests,placed,hops,flash,dais} from '../src/december/ceremony.ts'
import {at} from '../src/december/timing.ts'

const party=t=>guests.map((_,i)=>placed(i,t))
test('the agents work until the chip test has failed, then all of them leave',()=>{
  for(const g of party(1.1)){assert.equal(g.u,0);assert.equal(g.dressed,0);assert.equal(g.lift,0)}
  // "Failed" is fully lit at 0.7 seconds.
  assert.ok(Math.min(...guests.map(g=>g.go))>1)
  for(const g of party(2.9)){assert.equal(g.u,1);assert.equal(g.dressed,1)}
  assert.equal(guests.filter(g=>g.lead).length,1)
})
test('every agent has a partner beside them when the rings meet',()=>{
  const p=party(3.23)
  assert.equal(p.length%2,0)
  for(let i=0;i<p.length;i+=2){
    assert.equal(p[i+1].x-p[i].x,88)
    assert.equal(p[i].z,p[i+1].z)
    assert.equal(p[i].step,i?0:dais)
  }
})
test('footfalls land on the floor and the camera flashes in the middle of the cheer',()=>{
  for(const [i,{go,run}] of guests.entries()){
    let landings=0,down=true
    for(let f=0;f<=run*240;f++){
      const {lift}=placed(i,go+f/240)
      assert.ok(lift>=0&&lift<24)
      if(lift<1.5!==down){down=!down;landings+=down}
    }
    assert.equal(landings,hops(i))
  }
  for(const g of party(flash))assert.ok(g.lift>10&&g.cheer>.3)
  assert.ok(flash<at.claude-at.wedding)
})
