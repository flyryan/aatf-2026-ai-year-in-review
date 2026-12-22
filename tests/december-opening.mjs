import test from 'node:test'
import assert from 'node:assert/strict'
import {pose} from '../src/december/robot.ts'
import {silicon} from '../src/december/flight.ts'
import {vane} from '../src/december/board.ts'
import {plates,light} from '../src/december/night.ts'
import {focus} from '../src/december/stage.ts'
import {transform,lens,plane,faces} from '../src/december/space.ts'

test('the block stays in contact from lift through the return to the centre drawer',()=>{
  for(const t of [1.4,4.86]){
    const p=pose(t)
    assert.equal(p.x,0)
    assert.equal(p.y,p.wrist)
    assert.equal(p.grip,1)
    assert.equal(p.z,p.extension)
  }
  for(let f=87;f<291;f++){
    const p=pose(f/60)
    assert.equal(p.grip,1)
    if(p.y>65)assert.ok(Math.abs(p.x)<53)
  }
  assert.equal(pose(3).extension,0)
  assert.equal(pose(6.3).extension,0)
  assert.equal(pose(6.3).grip,0)
})
test('satellite rows and puzzle vanes carry the exact counts',()=>{
  const chips=t=>Array.from({length:6},(_,i)=>silicon(t,i)*12).reduce((a,b)=>a+b)
  assert.equal(chips(0),0)
  assert.equal(chips(3),72)
  const points=t=>Array.from({length:100},(_,i)=>vane(i,t)).filter(v=>v.p===1).length
  assert.deepEqual([.1,2,5,6.4].map(points),[0,24,91,91])
  assert.deepEqual(plates.map(p=>p.year),[2019,2022,2023])
})
test('the box keeps straight edges and its near face points towards the camera',()=>{
  const p=lens(transform(.3,-.42,.12))
  const face=plane(p,-100,-100,100,200,200)
  const [a,b]=face,m=p(0,-100,100)
  assert.ok(faces(face))
  assert.ok(Math.abs((b[0]-a[0])*(m[1]-a[1])-(b[1]-a[1])*(m[0]-a[0]))<1e-7)
})
test('the headlamp converges on the desk lamp on either side of the portrait breakpoint',()=>{
  for(const [w,h] of [[1440,810],[390,844],[900,900]]){
    const s={...focus(w,h),w,h,t:6.4}
    const {headX,headY}=light(s)
    assert.ok(Math.abs(headX/w-(s.tall?.159:.286))<.02)
    assert.ok(Math.abs(headY/h-(s.tall?.268:.172))<.03)
  }
})
