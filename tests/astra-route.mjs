import test from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,PerspectiveCamera,Vector3} from 'three'
import {bells,keys,strings,drop,headlamp,point,place,landing,rail,trackZ} from '../src/astra/route.ts'
import {hits} from '../src/astra/cues.ts'
import {ball} from '../src/astra/mallet.ts'
import {breach,shimmer} from '../src/astra/current.ts'
import {Build} from '../src/astra/build.ts'
import {deflection,keyCap,flex,mode,nodeOffset,rack} from '../src/astra/keys.ts'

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

test('No key depresses early or misses the mallet, and lamp and drop stay distinguishable',()=>{
  for(const key of keys){
    const b=keyCap(key)
    assert.equal(deflection(-1/60),0)
    assert.equal(deflection(0),0)
    assert(deflection(2/60)<-.05)
    assert(deflection(5)<.00001)
    assert(b.pigment.some((v,i)=>i%4===3&&v===14&&b.details[3*(i-3)/4+2]===key.t))
  }
  const c=new PerspectiveCamera(60,1,.08,900)
  for(const a of [16/9,9/16,1]){
    for(let i=16*60;i<24*60;i++){
      const t=i/60
      place(c,t,a)
      const delta=point(ball(t)).project(c).sub(point(headlamp(t)).project(c))
      assert(Math.hypot(delta.x,delta.y/a)>.16)
    }
  }
})

test('Sounding bars bend around fixed pins while the short rests stay below the arc',()=>{
  const b=new Build()
  rack(b,1.6,-126.4)
  const pegs=new Set()
  for(let i=0;i<b.xyz.length;i+=3){
    const [x,y,z]=b.xyz.slice(i,i+3)
    if(y>rail+.93)pegs.add(Math.round(z/3.2)+':'+Math.sign(x-3.57))
  }
  assert.equal(pegs.size,80)
  for(let i=0;i<40;i++){
    const z=-i*3.2,key=keys.find(k=>Math.abs(k.z-z)<1e-6)
    for(const sign of [-1,1])assert(pegs.has(-i+':'+sign))
    if(!key){
      const impact=ball(16-z/16)
      assert(impact[1]-.185>rail+.97+.5)
      continue
    }
    const mesh=new Mesh(keyCap(key).geometry())
    const p=mesh.geometry.getAttribute('position'),n=mesh.geometry.getAttribute('normal')
    const rest=p.array.slice(),shading=n.array.slice()
    const bend=flex(mesh,key.size)
    const stroke=deflection(2/60)
    bend(stroke)
    const peak=p.array.slice()
    const anchors=new Set()
    for(let j=0;j<p.count;j++){
      const x=p.getX(j),change=p.getY(j)-rest[3*j+1]
      if(Math.abs(Math.abs(x)/key.size-nodeOffset)<1e-5){
        assert(Math.abs(change)<1e-6)
        anchors.add(Math.sign(x))
      }
      if(!x)assert(Math.abs(change-stroke)<1e-6)
      assert(p.getY(j)+1.03>.704)
      assert(Number.isFinite(n.getX(j)))
    }
    assert.equal(anchors.size,2)
    assert(mode(0,key.size).y===1&&mode(.5*key.size,key.size).y<0)
    bend(deflection(8/60));bend(stroke)
    assert.deepEqual(p.array,peak)
    bend(0)
    assert.deepEqual(p.array,rest);assert.deepEqual(n.array,shading)
    mesh.geometry.dispose();mesh.material.dispose()
  }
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

test('The five wakes start at the drop, stay in shot and meet the whale precisely on the downbeat',()=>{
  const camera=new PerspectiveCamera(60,1,.08,900)
  for(const i of [0,1,2,3,4]){
    for(const [t,p] of [[hits.plunge[0],landing],[hits.breach[0],breach]]){
      const [x,y,z]=shimmer(t,i)
      assert(Math.hypot(x-p[0],z-p[2])<.000001)
      assert(y>0&&y<.03)
    }
    for(const aspect of [9/19.5,9/16,1,16/9]){
      for(let frame=32*60;frame<=35.2*60;frame++){
        const t=frame/60
        place(camera,t,aspect)
        const s=point(shimmer(t,i)).project(camera)
        assert(Math.abs(s.x)<.87&&Math.abs(s.y)<.75,`wake ${i} left the picture at ${t}, ${s.toArray()}`)
      }
    }
  }
  const gap=t=>shimmer(t,0)[0]-shimmer(t,4)[0]
  assert(gap(33.15)<-6&&gap(34.36)>8)
})

test('The camera rounds the dives and banks without snapping toward an impact',()=>{
  const camera=new PerspectiveCamera(60,1,.08,900)
  let previous,lastDelta
  for(let i=470;i<35.2*60;i++){
    place(camera,i/60,16/9)
    const forward=camera.getWorldDirection(new Vector3())
    if(previous){
      const delta=forward.clone().sub(previous).multiplyScalar(60*180/Math.PI)
      if(lastDelta){
        const change=delta.distanceTo(lastDelta)*60
        assert(change<84,`angular acceleration of ${change} deg/s² at ${i/60}`)
      }
      lastDelta=delta
    }
    previous=forward
  }
})
