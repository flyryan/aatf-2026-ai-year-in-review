import assert from 'node:assert/strict'
import test from 'node:test'
import {PerspectiveCamera,Vector3} from 'three'
import {advance,scanning} from '../src/december/archive.ts'
import {feed,speed,stride,aim} from '../src/astra/roller.ts'
import {focus} from '../src/december/stage.ts'
import {duration} from '../src/astra/cues.ts'

test('the scanner picks up the moving print without losing a frame or a tooth',()=>{
  assert.equal(advance(0).travel,feed(duration))
  assert.equal(advance(0).speed,speed(duration))
  const dt=.00001
  for(let f=0;f<400;f++){
    const t=f/60
    const dx=(advance(t+dt).travel-advance(t-dt).travel)/(2*dt)
    assert.ok(Math.abs(dx-advance(t).speed)<.001)
    if(t>1.6&&t<3.2){
      assert.ok(Math.abs(advance(t).travel/stride-8)<1e-6)
      assert.equal(advance(t).speed,0)
    }
  }
  for(const t of [2.31,2.61,3,4.3])assert.ok(advance(t).blur<.01)
  assert.ok(advance(6).speed>advance(4.81).speed)
})
test('the real projector camera continues through the splice in both orientations',()=>{
  for(const aspect of [9/19,9/16,1,4/3,16/9,2.2]){
    const camera=new PerspectiveCamera(30,1,.08,64)
    const sample=t=>{
      aim(camera,t+duration,aspect)
      scanning(t,null).aim(camera,aspect)
      return new Vector3(0,0,0).project(camera)
    }
    assert.ok(sample(0).distanceTo(sample(1e-5))<.0001)
    const p=sample(2),v=focus(1080*aspect,1080)
    assert.ok(Math.abs((p.x+1)/2-v.x/(aspect*1080))<.0001)
    assert.ok(Math.abs((1-p.y)/2-v.y/1080)<.0001)
  }
})
