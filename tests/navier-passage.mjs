import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {align} from '../src/september/library.ts'
import {ascent,post,project,altitude,settled,surfaceTime,shaft,throat} from '../src/september/ascent.ts'
import {mouth,flume,depth,start,clear,passageCamera} from '../src/september/passage.ts'
import {rig,profile} from '../src/september/pose.ts'

const aspects=[.42,9/16,1,1.275,16/9,2.36,3.25]

test('the whirlpool has a narrowing profile, an illuminated extension past its outlet and a level rim',()=>{
  assert.deepEqual([depth(start),depth(29),depth(30.5),depth(clear)],[0,1,1,1])
  assert.equal(flume(0).r,1)
  assert.ok(flume(0).y===0)
  let prev=flume(0)
  for(let i=1;i<=1340;i++){
    const p=flume(i/1000)
    assert.ok(p.r<=prev.r&&p.r>=0&&p.y<prev.y)
    prev=p
  }
  assert.deepEqual(flume(1),{r:throat,y:-shaft})
  assert.ok(prev.y< -4&&prev.r===0)
})

test('the lens keeps its pose and field of view at the library handoff',()=>{
  for(const w of aspects){
    const hall=new PerspectiveCamera(),water=new PerspectiveCamera()
    align(hall,29,w,1)
    hall.updateMatrixWorld()
    passageCamera(water,29,w,1)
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

test('a one-way dive through the library pool becomes a rise under the centre of the other pool',()=>{
  for(const w of aspects){
    const eye=new PerspectiveCamera()
    let previous=Infinity,entered=0,exited=0
    for(let i=29*120;i<clear*120;i++){
      const t=i/120
      passageCamera(eye,t,w,1)
      const {x,y,z}=eye.position
      assert.ok(y<previous)
      if(previous>0&&y<=0)entered++
      if(previous>-shaft&&y<=-shaft)exited++
      if(y<0&&y>-shaft){
        const s=(-y/shaft)**(1/3.39)
        const a=3.7*s+t*.81
        assert.ok(Math.hypot(x-.037*Math.cos(a),z-.037*Math.sin(a))<.82*flume(s).r)
      }
      if(t>29.32)assert.ok(Math.abs(altitude(t)+(y+shaft)/throat)<1e-9)
      previous=y
    }
    assert.equal(entered,1)
    assert.equal(exited,1)
    const start=ascent(w,1,surfaceTime)
    assert.ok(Math.hypot(start.x,start.y,start.z)<1e-9)
    assert.ok(start.sy*start.paw.x-start.cy*start.paw.z>1)
    assert.ok(start.pitch>0)
  }
})

test('the crane clears the brass guard once, keeping Skunky in shot all the way round',()=>{
  for(const w of aspects){
    let previous=-Infinity,outer=false
    for(let i=0;i<=360;i++){
      const p=ascent(w,1,surfaceTime+(settled-surfaceTime)*i/360)
      const hand=project(p,p.paw.x,p.paw.y,p.paw.z)
      assert.ok(hand.d>0&&hand.x/w>.42&&hand.x/w<.84)
      assert.ok(hand.y>.55&&hand.y<.87)
      assert.ok(p.y>previous)
      previous=p.y
      const outside=Math.hypot(p.x,p.z)>=1
      if(outside&&!outer){
        assert.ok(p.y>.31&&p.x<-.7)
        outer=true
      }
      if(outer)assert.ok(outside)
    }
    assert.ok(outer)
  }
})

test('both hands stay planted on the curved rail as the camera turns',()=>{
  for(const w of aspects){
    let look=0,yaw=0
    for(let i=0;i<=300;i++){
      const t=surfaceTime+(settled-surfaceTime)*i/300
      const p=ascent(w,1,t)
      const r=rig(p)
      assert.ok(r.look>=look&&r.look<=1&&r.yaw>=yaw&&r.yaw<=1)
      look=r.look
      yaw=r.yaw
      const b=r.second
      const span=Math.hypot(b.x-p.paw.x,b.z-p.paw.z)*232/p.paw.y
      assert.ok(Math.abs(span-182)<.002)
      const far=project(p,b.x,b.y,b.z)
      assert.ok(Math.abs(far.x-r.origin.x-r.size*r.other.x)<1e-9)
      assert.ok(Math.abs(far.y-r.origin.y-r.size*r.other.y)<1e-9)
    }
  }
})

test('the camera finishes the arc with the same profile and joint positions as the held shot',()=>{
  for(const w of aspects){
    for(const t of [32.54,32.83,settled-.001,settled]){
      const r=rig(ascent(w,1,t))
      for(const key of ['look','yaw','center','head','bow','hips','foot','heel','root']){
        assert.deepEqual(r[key],profile[key],key+' moved at '+t+' on aspect '+w)
      }
    }
  }
})

test('the projected water edge, every stanchion and the grip land on the original composition',()=>{
  for(const w of aspects){
    const p=ascent(w,1,settled)
    const {q}=p
    for(let i=0;i<112;i++){
      const a=i*Math.PI/56
      const rim=project(p,Math.cos(a),0,Math.sin(a))
      const r=Math.hypot((rim.x-q.X)/q.waterX,(rim.y-q.Y)/q.waterY)
      assert.ok(Math.abs(r-1)<1e-9)
      const pole=post(a,q.railHeight/q.S)
      const u=project(p,pole.x,pole.y,pole.z)
      const v=project(p,pole.x,0,pole.z)
      assert.ok(Math.abs(u.x-q.X-q.railX*Math.cos(a))<1e-9)
      assert.ok(Math.abs(u.y-q.Y+q.railHeight-q.railY*Math.sin(a))<1e-9)
      assert.ok(Math.abs(v.y-u.y-q.railHeight)<1e-9)
    }
    const hand=project(p,p.paw.x,p.paw.y,p.paw.z)
    assert.ok(Math.hypot(hand.x-q.pawX,hand.y-q.pawY)<1e-9)
  }
})
