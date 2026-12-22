import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {bells,keys,strings,drop,headlamp,point,place,landing,rail,trackZ} from '../src/astra/route.ts'
import {hits} from '../src/astra/cues.ts'
import {ball} from '../src/astra/mallet.ts'

test('Each carillon, train and bridge attack happens at contact in world space',()=>{
  for(const section of [bells,keys,strings]){
    for(const [j,{t,contact,z}] of section.entries()){
      assert(point(drop(t)).distanceTo(point(contact))<.00001)
      if(j)assert(z<section[j-1].z)
    }
  }
  for(const [j,bell] of bells.entries())if(j){
    const prev=bells[j-1]
    assert(prev.z-bell.z>prev.radius+bell.radius+.19)
  }
  assert.deepEqual(drop(15.8),headlamp(15.8))
  for(const {t,z} of keys)assert.equal(trackZ(t),z)
  for(const {contact:[,y],height} of strings)assert(y>rail&&y<rail+height)
  assert(point(drop(hits.plunge[0])).distanceTo(point(landing))<.00001)
})

test('The leading edge strikes the lip, then the top of each bar and the side of each cable',()=>{
  for(const [parts,offset] of [[bells,[.196,0,0]],[keys,[0,.185,0]],[strings,[.216,0,0]]]){
    for(const {t,contact} of parts){
      const expected=point(contact).add(point(offset))
      assert(point(ball(t)).distanceTo(expected)<.00001)
    }
  }
  assert(point(ball(15.8)).distanceTo(point(headlamp(15.8)).add(point([0,0,-.184])))<1e-5)
})

test('The camera keeps a clear margin on all sides of the note over the entire flight',()=>{
  const camera=new PerspectiveCamera(60,1,.08,900)
  const up=new Vector3(0,1,0)
  for(const aspect of [9/19.5,9/16,1,4/3,16/9,21/9]){
    for(let frame=456;frame<=32*60;frame++){
      const t=frame/60
      place(camera,t,aspect)
      const p=point(drop(t)).project(camera)
      assert(Math.abs(p.x)<.8&&Math.abs(p.y)<.835&&p.z>0&&p.z<1,
        `drop near the edge at ${t} in ${aspect} aspect, ${p.toArray()}`)
      assert(up.clone().applyQuaternion(camera.quaternion).y>.68)
    }
  }
})
