import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {align} from '../src/september/library.ts'
import {chamber} from '../src/september/chamber.ts'
import {mouth,flume,depth,start,clear,passageCamera} from '../src/september/passage.ts'

const aspects=[.42,9/16,1,1.275,16/9,2.36,3.25]

test('the whirlpool has a narrowing profile, a closed bottom and a level rim',()=>{
  assert.deepEqual([depth(start),depth(29),depth(30.5),depth(clear)],[0,1,1,0])
  assert.equal(flume(0).r,1)
  assert.ok(flume(0).y===0)
  let prev=flume(0)
  for(let i=1;i<=1340;i++){
    const p=flume(i/1000)
    assert.ok(p.r<prev.r&&p.r>=0&&p.y<prev.y)
    prev=p
  }
  assert.ok(prev.y< -4&&prev.r===0)
})

test('the lens keeps its pose and field of view at the library handoff',()=>{
  for(const w of aspects){
    const hall=new PerspectiveCamera(),water=new PerspectiveCamera()
    align(hall,29,w,1)
    hall.updateMatrixWorld()
    passageCamera(water,29,w,1,chamber(w,1,29))
    for(const s of [0,.34,.65,.81,1.24]){
      const {r,y}=flume(s)
      for(let i=0;i<12;i++){
        const v=new Vector3(Math.cos(i)*r,y,Math.sin(i)*r)
        const a=v.clone().project(water),b=v.multiplyScalar(mouth).project(hall)
        assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-9)
      }
    }
  }
})

test('the lens travels down into the open throat and clears the rim exactly once',()=>{
  for(const w of aspects){
    const eye=new PerspectiveCamera()
    let lowest=0,changes=0,submerged=false
    for(let i=29*60;i<31*60;i++){
      const t=i/60
      passageCamera(eye,t,w,1,chamber(w,1,t))
      const {x,y,z}=eye.position
      if((y<0)!==submerged)changes++
      submerged=y<0
      lowest=Math.min(lowest,y)
      if(submerged){
        const s=(-y/(depth(t)*1.83))**(1/3.39)
        // Bound the lateral bend and the largest inward crest.
        assert.ok(Math.hypot(x,z)+.037+eye.near<.82*flume(s).r)
      }
    }
    assert.equal(changes,2)
    assert.ok(lowest<-.75)
  }
})

test('the perspective rim tracks the gallery until the surface settles',()=>{
  const eye=new PerspectiveCamera()
  for(const w of aspects){
    for(let i=30.95*60;i<clear*60;i++){
      const t=i/60,q=chamber(w,1,t)
      passageCamera(eye,t,w,1,q)
      for(let j=0;j<24;j++){
        const a=j*Math.PI/12
        const p=new Vector3(Math.cos(a),0,Math.sin(a)).project(eye)
        const x=((p.x+1)*w/2-q.X)/q.waterX,y=((1-p.y)/2-q.Y)/q.waterY
        assert.ok(Math.abs(Math.hypot(x,y)-1)<1e-8)
      }
    }
  }
})
