import test from 'node:test'
import assert from 'node:assert/strict'
import {arcade,closeCamera,swing} from '../src/riemann/closeup.ts'
import {spread} from '../src/riemann/smear.ts'
import {view} from '../src/riemann/light.ts'

const shapes=[[1920,1080],[1440,1080],[1080,1920],[2340,1080]].map(s=>view(...s))
const over=(a,b,step=1/60)=>Array.from({length:Math.round((b-a)/step)},(_,i)=>a+i*step)

test('The copies of the arcade lie evenly along its way and centred on its place',()=>{
  for(const length of [1,9,24]){
    let all=[0]
    for(const taps of spread(length))all=all.flatMap(x=>taps.map(y=>x+y))
    all.sort((a,b)=>a-b)
    const step=length/all.length
    all.forEach((x,i)=>assert.ok(Math.abs(x-(i+.5-all.length/2)*step)<1e-9))
  }
})

test('While the arcade is fast the bars of its railing run into one another, and at rest it is sharp',()=>{
  for(const v of shapes){
    // One bar every 83, its own width included.
    for(const t of over(60.1,61.3))assert.ok(swing(v,t)>83-8,`${v.w} ${t}`)
    for(const t of over(63,69))assert.equal(swing(v,t),0)
    // From full speed to rest without a jump.
    for(const t of over(61.2,69))assert.ok(Math.abs(swing(v,t)-swing(v,t+1/60))<5,`${v.w} ${t}`)
  }
})

test('The arcade stands where the camera of the close-up puts it',()=>{
  for(const v of shapes)for(const t of over(60,69,.25)){
    const {drift}=closeCamera(v,t)
    assert.ok(Math.abs(arcade(v,t).x-v.w*(v.portrait?.56:.71)-.81*v.h*drift)<1e-9)
  }
})
