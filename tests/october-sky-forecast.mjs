import {test} from 'node:test'
import assert from 'node:assert/strict'
import {aiTrack,physicsTrack,isaias,official} from '../src/october/sky/weather.ts'

test('The official forecast leans toward the eastern models while the landfall stays distinct',()=>{
  for(const path of [aiTrack,physicsTrack,isaias,official]){
    assert.deepEqual(path(0),isaias(0))
    for(let i=1;i<=100;i++)assert.ok(path(i/100)[1]<path((i-1)/100)[1])
  }
  for(let i=1;i<=100;i++){
    const u=i/100
    const west=physicsTrack(u)[0],east=aiTrack(u)[0],x=official(u)[0]
    assert.ok(x>west&&x<east)
    assert.ok(x-west>east-x)
  }
  assert.deepEqual(isaias(1),[595,96])
  assert.ok(official(1)[0]<isaias(1)[0])
})
