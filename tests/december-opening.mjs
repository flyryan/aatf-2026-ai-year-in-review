import test from 'node:test'
import assert from 'node:assert/strict'
import {pose,rest,pull,reach} from '../src/december/robot.ts'
import {silicon} from '../src/december/flight.ts'
import {vane} from '../src/december/board.ts'
import {plates,light} from '../src/december/night.ts'
import {lamp,ground,radius,travel,turn,ride} from '../src/december/robotaxi.ts'
import {focus} from '../src/december/stage.ts'
import {transform,lens,plane,faces} from '../src/december/space.ts'

test('one arm shuts the block away before the second arm arrives to look for it',()=>{
  const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<e,a+' ≠ '+b)
  // The block reaches the open drawer in the first pair of jaws.
  for(const t of [1.1,1.25]){
    const {out,store}=pose(t)
    assert.equal(out,reach)
    near(store.x,0);near(store.y,rest);near(store.z,out-86);assert.equal(store.grip,1)
  }
  assert.ok(pose(1.6).store.grip<.7)
  // All three drawers are shut and nothing has reached them.
  for(let f=134;f<240;f++){
    const {out,seek}=pose(f/60)
    near(out,0)
    if(f<197)assert.ok(seek.y<pull-150)
  }
  assert.ok(pose(3.1).seek.x<-200)
  assert.equal(pose(3).recall,0);assert.equal(pose(3.4).recall,1)
})
test('the second arm holds the middle handle all the way open',()=>{
  for(let f=242;f<282;f++){
    const {out,seek}=pose(f/60)
    assert.equal(seek.x,0);assert.equal(seek.grip,1)
    assert.ok(Math.abs(seek.z-out-33)<1e-9)
  }
  assert.equal(pose(4.7).out,reach)
  assert.ok(pose(4.95).seek.grip<.3)
  assert.equal(pose(6.4).seek.y<-1000,true)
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
test('the robotaxi rolls without slipping and settles before the push into its lamp',()=>{
  const s={...focus(1920,1080),w:1920,h:1080}
  const way=t=>{const {shift,size}=light({...s,t});return travel(t,shift,size)}
  for(let f=0;f<384;f++){
    const [a,b]=[way(f/60),way((f+1)/60)]
    assert.ok(b>a)
    // The tread covers exactly the road that passes underneath it, and
    // never far enough in one frame to look as if it turned backwards.
    const roll=turn(a)-turn(b)
    assert.ok(Math.abs(roll*radius-(b-a))<1e-9)
    assert.ok(roll<Math.PI*2/15/2,'spokes at '+f)
  }
  for(let f=312;f<=384;f++){const {heave,pitch}=ride(f/60);assert.ok(Math.abs(heave)+Math.abs(pitch)<1e-9)}
})
test('the reported headlight is the painted one in every frame and either orientation',()=>{
  const hub=ground-radius
  for(const [w,h] of [[1920,1080],[1080,1920],[390,844]]){
    const s={...focus(w,h),w,h}
    let last
    for(let f=0;f<=384;f++){
      const t=f/60,{headX,headY,pivotX,pivotY,size}=light({...s,t})
      // Walk the lens through the springs, then through the camera.
      const {heave,pitch}=ride(t),k=size*s.k,x=lamp.x,y=lamp.y-hub
      const u=x*Math.cos(pitch)-y*Math.sin(pitch),v=hub+heave+x*Math.sin(pitch)+y*Math.cos(pitch)
      assert.ok(Math.hypot(pivotX+(u-lamp.x)*k-headX,pivotY+(v-lamp.y)*k-headY)<.05,w+' '+t)
      assert.ok(headX>0&&headX<w&&headY>0&&headY<h)
      if(last)assert.ok(Math.hypot(headX-last[0],headY-last[1])<.02*Math.hypot(w,h))
      last=[headX,headY]
    }
  }
})
