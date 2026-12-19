import test from 'node:test'
import assert from 'node:assert/strict'
import {agents,station,dispatch,libraryCamera,travel,radius,levels,ceiling} from '../src/september/camera.ts'

test('ten levels hold a thousand distinct lamps each and every depicted signal has a sender',()=>{
  assert.equal(agents,10000)
  const stations=new Map(),occupied=Array(levels).fill(0)
  for(let i=0;i<agents;i++){
    const {x,y,z,level,trigger}=station(i)
    occupied[level]++
    assert.ok(y>0&&y<ceiling)
    assert.ok(Math.abs(Math.hypot(x,z)-(radius-.114))<1e-8)
    stations.set([x,y,z].join(),trigger)
  }
  assert.deepEqual(occupied,Array(10).fill(1000))
  assert.equal(stations.size,10000)
  for(let i=0;i<994;i++){
    const {from,to,start,duration,final}=dispatch(i)
    assert.ok(stations.get(from.join())<start)
    assert.notDeepEqual(from,to)
    if(final){
      assert.ok(start+duration<29.6)
      assert.ok(Math.hypot(to[0],to[2])<2.81&&to[1]<.2)
    }else{
      assert.ok(stations.get(to.join())<start+duration)
    }
  }
})
test('gallery camera stays inside the balconies, faces the water and is independent of frame order',()=>{
  for(const aspect of [.46,.5625,1,1.3,16/9,24/9]){
    for(let i=7*60;i<=30*60;i++){
      const a=libraryCamera(i/60,aspect),[x,y,z]=a.position
      assert.ok(Math.hypot(x,z)<20.9&&y>0&&y<ceiling)
      assert.ok(a.fov>20&&a.fov<130)
      assert.ok(Math.abs(Math.hypot(...a.target.map((v,j)=>v-a.position[j]))-1)<1e-9)
      const b=libraryCamera((i+1)/60,aspect)
      assert.ok(Math.abs(a.roll-b.roll)<.005&&Math.abs(a.pitch-b.pitch)<.025)
    }
    const a=libraryCamera(29.05,aspect)
    assert.ok(Math.abs(a.position[0])+Math.abs(a.position[2])<.000001)
    assert.equal(a.pitch,-Math.PI/2)
    libraryCamera(8,aspect)
    assert.deepEqual(a,libraryCamera(29.05,aspect))
  }
})
test('dolly velocity is continuous on both sides of intermediate keys',()=>{
  const knots=[[2,0],[3,1],[5,6],[7,-2],[9,-3]]
  for(const [time,value] of knots){
    const h=1e-5
    assert.ok(Math.abs((travel(time+h,knots)-2*value+travel(time-h,knots))/h)<.0001)
  }
})
