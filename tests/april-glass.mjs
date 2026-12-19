import assert from 'node:assert/strict'
import test from 'node:test'
import {flight,glassTime,lit,glintTime,total,opus,keyContact,keyPose,touchFlash} from '../src/april/glassMotion.ts'
import {project} from '../src/april/enamel.ts'
import {glassCamera} from '../src/april/glass.ts'
import {april} from '../src/april/timing.ts'
import {panToKey,panToPaper,panEnd,sketchStart} from '../src/april/track.ts'
import {harborCamera} from '../src/march/harbor.ts'
import {tower,center} from '../src/windmill/geometry.ts'
import {shot} from '../src/march/camera.ts'

const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0)
const views=[[320,568],[390,844],[768,1024],[1000,894],[1000,892],[1440,810],[1920,720]]

test('the camera starts on March’s last frame and keeps the board, key and page on one desk',()=>{
  const match=(a,b)=>{
    for(const key of ['left','top','width'])assert.ok(Math.abs(a[key]-b[key])<1e-8,key)
  }
  for(const [w,h] of views){
    const start=glassCamera(w,h,0),end=glassCamera(w,h,24)
    match(panToKey(start,0).board,harborCamera(w,h,11))
    match(panToKey(start,panEnd).camera,start)
    const tall=w/h<1.12
    const paper=shot(w,h,663,259,tall?Math.max(521,834*w/h):Math.max(891,540*w/h),tall?.5:.68,tall?.629:.466)
    match(panToPaper(end,paper,paper,0).camera,end)
    match(panToPaper(end,paper,paper,sketchStart).paper,paper)
    assert.equal(panEnd,4)
    let shared=0,both=0,last,origin,page
    for(let i=0;i<=panEnd*60;i++){
      const {camera,board}=panToKey(start,i/60)
      const x=(frame,u)=>(u-frame.left)/frame.width
      const y=(frame,v)=>(v-frame.top)*w/h/frame.width
      const key=x(camera,608)
      if(i)assert.ok(last>=key-1e-8&&last-key<.011)
      last=key
      if(key<1&&x(board,tower.x)>.02&&y(board,tower.y-88)<.98&&y(camera,422)>.02)shared++
      if(x(camera,730)<1&&x(board,center(2)[0])>.02&&y(board,tower.y-88)<.98&&y(camera,422)>.02)both++
      // Express both objects in the same world space at every frame.
      const root=(a,b)=>({left:a.left-b.left*a.width/b.width,top:a.top-b.top*a.width/b.width,width:a.width/b.width})
      const q=panToPaper(end,paper,paper,i/60)
      origin??=root(camera,board)
      page??=root(q.camera,q.paper)
      match(root(camera,board),origin)
      match(root(q.camera,q.paper),page)
    }
    assert.ok(both>=36,'both props must be in frame together at '+w)
    assert.ok(shared>=80,'no room to see both the windmill and key at '+w)
  }
})

test('the second test starts from zero and every reflection follows the recorded score',()=>{
  assert.deepEqual(opus.map(t=>april.glass+t),[181.60,182.02])
  assert.equal(lit(opus[1]),0)
  assert.equal(april.glass+glintTime(1),184.50)
  assert.equal(april.glass+glintTime(total),187.20)
  assert.equal(april.glass+keyContact,193.87)
  assert.equal(total,181)
  for(let n=1;n<=181;n++){
    const t=glintTime(n)
    assert.equal(lit(t-1e-5),n-1)
    assert.equal(lit(t),n)
    assert.equal(lit(t+.00001),n)
  }
  assert.equal(lit(16),181)
})

test('the butterfly perches in profile with three strokes on takeoff and two on landing',()=>{
  for(const t of [-1,0,.78,keyContact,21.2,22.5,24]){
    const f=flight(t)
    assert.equal(f.profile,1)
    assert.ok(f.axis[0]<-.8&&f.axis[1]<0&&f.normal[1]<-.8)
    for(const hind of [true,false]){
      const near=f.plane(-1,hind),far=f.plane(1,hind)
      assert.ok(near.near&&!far.near)
      assert.ok(near.root[2]>0&&far.root[2]<0)
      assert.ok(-near.along[1]<-.8&&far.along[1]<-.7)
    }
  }
  assert.equal(flight(14.2).profile,0)
  assert.ok(Math.abs(flight(keyContact).heading-flight(0).heading-2*Math.PI)<1e-8)
  const strokes=[]
  for(let i=25;i<keyContact*60;i++){
    const f=flight(i/60)
    const prev=flight((i-1)/60)
    if(i<=17.38*60)assert.ok(f.heading>=prev.heading)
    if(f.angle>.9&&f.angle>flight((i-1)/60).angle&&f.angle>flight((i+1)/60).angle)strokes.push(i)
  }
  const cues=[173.78,175.22,176.74,190.62,192.14]
  assert.equal(strokes.length,cues.length)
  strokes.forEach((i,n)=>assert.ok(Math.abs(i/60+april.glass-cues[n])<=1/120))
})

test('takeoff leaves over two seconds to bank without rushing the side profile',()=>{
  let last=flight(0),moving=0
  for(let i=1;i<=360;i++){
    const f=flight(i/120)
    const speed=(f.heading-last.heading)*120
    if(speed>1e-6)moving++
    assert.ok(speed>=0&&speed<2.9,'turn rate at '+i/120)
    assert.ok(Math.acos(Math.min(1,dot(f.axis,last.axis)))*120<3.3,'nose swings too fast at '+i/120)
    last=f
  }
  assert.ok(moving/120>2.15)
})

test('at seven seconds the turn is finished and the butterfly comes forward and straight up',()=>{
  const turn=april.start+7-april.glass
  const start=flight(turn)
  assert.ok(start.axis[1]<-.5&&start.axis[2]<-.8)
  let last=start
  for(let i=1;i<=198;i++){
    const t=turn+i/120,f=flight(t)
    assert.equal(f.heading,0)
    assert.ok(f.pitch>last.pitch&&f.axis[2]<0,'pull-up at '+t)
    assert.ok(f.y<last.y&&f.size>last.size)
    for(const [w,h] of views){
      const view=glassCamera(w,h,t)
      assert.ok(Math.abs((f.x-view.left)/view.width-(w/h<1.12?.5:.685))<1e-8)
    }
    // The forewings and hindwings must not all go edge-on together.
    for(const sign of [-1,1]){
      const area=[false,true].map(hind=>Math.abs(f.plane(sign,hind).normal[2]))
      assert.ok(area[0]+area[1]>.38,'lost both panels at '+t)
    }
    last=f
  }
  assert.ok(last.axis[1]>.95&&last.normal[2]<-.95)
})

test('the last wingbeat carries the butterfly through the bend without a pause',()=>{
  const turn=april.start+7-april.glass
  for(let i=-36;i<=90;i++){
    const t=turn+i/120,a=flight(t),b=flight(t+1/120)
    // Depth keeps increasing even at the low point of the dive.
    assert.ok((b.size-a.size)*120>.08,'loses forward speed at '+t)
    if(i>=0)assert.ok((a.y-b.y)*120>45,'stalls in the climb at '+t)
  }
})

test('the key and window hold still during both tests and the zoom stays centred on the shaft',()=>{
  for(const [w,h] of views){
    const view=glassCamera(w,h,3)
    const screenX=(camera,x)=>(x-camera.left)/camera.width
    const shaft=screenX(view,603),centre=screenX(view,flight(3).x)
    for(let i=3*60;i<=24*60;i++){
      const t=i/60,camera=glassCamera(w,h,t)
      assert.ok(Math.abs(screenX(camera,603)-shaft)<1e-9,'key slides at '+t)
      if(t<=16){
        assert.deepEqual(camera,view)
        assert.equal(screenX(camera,flight(t).x),centre)
      }
    }
  }
})

test('the key moves and flashes just once, after the feet touch it',()=>{
  const still=keyPose(0)
  for(let i=-4*60;i<keyContact*60;i++){
    assert.deepEqual(keyPose(i/60),still)
    assert.equal(touchFlash(i/60),0)
  }
  assert.deepEqual(keyPose(keyContact),still)
  assert.equal(touchFlash(keyContact),0)
  assert.notDeepEqual(keyPose(keyContact+.036),still)
  assert.equal(touchFlash(keyContact+.05),1)
  assert.deepEqual(keyPose(keyContact+.2),still)
  for(let i=30;i<=180;i++)assert.equal(touchFlash(keyContact+i/60),0)
})

test('the chest faces us, turns side-on, then faces down over the key',()=>{
  // Positive high is the dorsal side. The feet are on its negative side.
  for(let i=5*120;i<=24*120;i++){
    const f=flight(i/120)
    assert.ok(f.normal[2]<0,'back shown at '+i/120)
    if(i<14.5*120)assert.ok(f.normal[2]<-.94)
    if(i>18.7*120)assert.ok(f.normal[1]<-.94)
    if(i>17*120&&i<17.5*120)assert.ok(f.base[2]<-.95&&f.axis[1]>.7)
  }
})

test('the head leads a single right bank and the camera never overtakes it on the way to the key',()=>{
  let last=flight(14.5),angle=Math.atan2(-last.axis[1],-last.axis[0]),braking=false
  for(let i=14.5*120+1;i<=Math.ceil(keyContact*120);i++){
    const t=i/120,f=flight(t)
    assert.ok(f.axis[0]<=0&&f.x>=last.x-1e-8,'drifts left at '+t)
    const next=Math.atan2(-f.axis[1],-f.axis[0])
    if(next<angle)braking=true
    if(braking)assert.ok(next<=angle+1e-6,'turns back after levelling at '+t)
    for(const [w,h] of views){
      const a=glassCamera(w,h,t-1/120),b=glassCamera(w,h,t)
      const u=(last.x-a.left)/a.width,v=(f.x-b.left)/b.width
      assert.ok(v>=u-1e-8,'apparent reversal at '+t+' on '+w)
    }
    angle=next;last=f
  }
  assert.ok(braking)
  assert.equal(last.x,flight(0).x)
  assert.equal(last.y,flight(0).y)
})

test('head, spine and tail keep their lengths through both turns and the head-on pass',()=>{
  for(let i=0;i<=24*120;i++){
    const f=flight(i/120)
    const [x,y,z]=[f.base,f.axis,f.normal]
    const cross=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]]
    assert.ok(Math.abs(dot(cross,z)+1)<1e-8,'sides swapped at '+i/120)
    for(const [side,along,up] of [[0,-55,-6],[0,226,0],[-7,-75,1],[7,-75,1],[30,-11,0]]){
      const [x,y]=project(f,side,along,up)
      const z=side*f.base[2]+along*f.axis[2]+up*f.normal[2]
      assert.ok(Math.abs(Math.hypot(x,y,z)-Math.hypot(side,along,up))<1e-8)
    }
  }
})

test('all four wings rotate on rigid axes and clear the caption through takeoff and landing',()=>{
  for(let i=0;i<=24*60;i++){
    const t=i/60,f=flight(t)
    for(const sign of [-1,1]){
      for(const hind of [true,false]){
        const {along:x,axis:y,normal:z,root,hinge,j}=f.plane(sign,hind)
        for(const axis of [x,y,z])assert.ok(Math.abs(dot(axis,axis)-1)<1e-9)
        for(const pair of [[x,y],[x,z],[y,z]])assert.ok(Math.abs(dot(...pair))<1e-9)
        // Hull landmarks in the coordinates of the production drawing.
        const tips=hind?[[309,311],[318,161],[81,200]]:[[440,-291],[438,-236],[334,-75]]
        for(const [u,v] of tips){
          const world=d=>f.size*(root[d]+(v-j)*y[d]+(sign*u-hinge)*x[d])
          for(const [w,h] of views){
            const view=glassCamera(w,h,t)
            const a=(f.x+world(0)-view.left)/view.width
            const b=(f.y+world(1)-view.top)/view.width*w/h
            assert.ok(a>.016&&a<.984&&b>.016&&b<.984,'wingtip clipped at '+t+' on '+w)
            if(w/h>=1.12)assert.ok(a>.402,'wingtip crosses the headline at '+t+' on '+w)
            else assert.ok(b>.29,'wingtip crosses the stacked caption at '+t+' on '+w)
          }
        }
      }
    }
  }
})

test('reduced motion shows four still poses and never an intermediate total',()=>{
  const times=new Set()
  for(let i=0;i<24*60;i++)times.add(glassTime(i/60,true))
  assert.equal(times.size,4)
  assert.equal(lit(glassTime(11.2,true)),181)
  assert.equal(lit(glassTime(10.4,true)),0)
})
