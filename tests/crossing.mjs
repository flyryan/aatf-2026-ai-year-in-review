import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,PerspectiveCamera} from 'three'
import {dart,chase,wing,deckHalfWidth,clearSpan,cameraAt} from '../src/september/crossing.ts'

test('the same paper dart and camera pass under the central span in that order',()=>{
  let fore=false,behind=false
  for(let n=-244;n<935;n++){
    const t=n/120,p=dart(t),eye=chase(t)
    assert.ok(p.position.z<eye.position.z)
    assert.ok(eye.position.z>chase(t+.001).position.z)
    assert.ok(p.position.z>dart(t+.001).position.z)
    const nose=new Vector3(1,0,0).applyQuaternion(p.rotation)
    const velocity=dart(t+.001).position.sub(p.position).normalize()
    assert.ok(velocity.dot(nose)>.975)
    for(const point of [eye.position,p.position,...[-1,1].map(s=>new Vector3(-.536,.105,.438*s)
      .multiplyScalar(wing).applyQuaternion(p.rotation).add(p.position))]){
      assert.ok(point.y>1.5)
      if(Math.abs(point.z)<deckHalfWidth){
        assert.ok(Math.abs(point.x)<clearSpan/2-4)
        assert.ok(point.y<9.57-5*(point.x/31)**2-1)
      }
    }
    if(p.position.z<deckHalfWidth&&eye.position.z>deckHalfWidth)fore=true
    if(p.position.z< -deckHalfWidth&&eye.position.z< -deckHalfWidth)behind=true
  }
  assert.ok(fore&&behind)
})

test('framing changes with the viewport without swapping the flight path',()=>{
  const cam=new PerspectiveCamera()
  for(const [w,h] of [[1920,1080],[2560,960],[820,1180],[390,844]]){
    for(let i=-38;i<209;i++){
      const t=i/30
      cameraAt(cam,w,h,t)
      const {x,y,z}=dart(t).position.project(cam)
      assert.ok(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<1)
      assert.ok(cam.position.equals(chase(t).position))
    }
  }
})
