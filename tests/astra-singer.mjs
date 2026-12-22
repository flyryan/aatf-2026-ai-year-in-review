import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector2,Vector3,PerspectiveCamera} from 'three'
import {Swim,size,leading} from '../src/astra/swim.ts'
import {singer,eye,jointCount,axle,finBase,finLength,finRest} from '../src/astra/body.ts'
import {constellations} from '../src/astra/constellation.ts'
import {breach} from '../src/astra/current.ts'
import {point,place} from '../src/astra/route.ts'
import {colourAt} from '../src/astra/timbre.ts'
import {hits} from '../src/astra/cues.ts'

test('The visible voice belongs to the calls and goes quiet before the five notes',()=>{
  const p=new Vector2()
  for(let i=0;i<=57.6*60;i++){
    const t=i/60
    const {x,y}=colourAt(t,p)
    assert(x>=0&&x<=1&&y>=0&&y<=1)
    if(t<=hits.breach[0]||t>=40.8&&t<=hits.song[0]||t>=51.6)assert.equal(x,0)
  }
  const a=colourAt(36.4,p).clone(),b=colourAt(39.4,p).clone()
  assert(a.x>b.x&&a.y<.2&&b.y>.8)
  assert.deepEqual(colourAt(36.4,p),a)
})

test('The compact whale has closed outward shells, even at the tips after quantizing',()=>{
  const mesh=singer()
  const {position,normal,guide}=mesh.attributes
  assert(position.count<65535)
  assert.equal(position.count,guide.count)
  const p=i=>new Vector3().fromBufferAttribute(position,i)
  const n=i=>new Vector3().fromBufferAttribute(normal,i)
  const volumes=new Map(),borders=new Map()
  const edge=(a,b)=>{
    const key=Math.min(a,b)*65536+Math.max(a,b)
    const [count,orientation]=borders.get(key)??[0,0]
    borders.set(key,[count+1,orientation+Math.sign(b-a)])
  }
  for(let i=0;i<mesh.index.count;i+=3){
    const [u,v,w]=mesh.index.array.subarray(i,i+3)
    const part=guide.getX(u),a=p(u),b=p(v),c=p(w)
    const face=b.clone().sub(a).cross(c.clone().sub(a))
    assert(face.length()>1e-10)
    for(const j of [u,v,w]){
      assert.equal(guide.getX(j),part)
      assert(guide.getW(j)>=0&&guide.getW(j)<=jointCount-1)
      assert(face.dot(n(j))>0,`inverted surface in part ${part}`)
    }
    edge(u,v);edge(v,w);edge(w,u)
    volumes.set(part,(volumes.get(part)??0)+a.dot(b.cross(c))/6)
  }
  for(const [count,orientation] of borders.values())assert(count===2&&!orientation)
  assert.equal(volumes.size,11)
  assert([...volumes.values()].every(n=>n>0))
  assert(Math.abs(volumes.get(1)-volumes.get(2))<1e-6)
  assert(eye.z>1&&eye.x>3.2)
  mesh.dispose()
})

test('A seek rebuilds the same sky on both fins without crossing the eyes',()=>{
  const whale=singer(),sky=constellations(whale),copy=constellations(whale)
  const {position,guide,seed}=sky.attributes
  assert(position.count>20000&&position.count<45000)
  assert.deepEqual(seed.array,copy.attributes.seed.array)
  assert.deepEqual(position.array,copy.attributes.position.array)
  const seen=new Set()
  for(let i=0;i<position.count;i++){
    const part=guide.getX(i)
    seen.add(part)
    assert(guide.getW(i)>=0&&guide.getW(i)<=jointCount-1)
    if(!part)assert(Math.hypot(position.getX(i)-eye.x,position.getY(i)-eye.y)>.355)
  }
  assert.deepEqual([...seen],[0,1,2,3,4])
  whale.dispose();sky.dispose();copy.dispose()
})

test('The first part of the whale to touch the water meets all five lights',()=>{
  const swim=new Swim(),mesh=singer()
  const {position:p,guide:g}=mesh.attributes
  const t=hits.breach[0]
  swim.pose(t)
  assert(point(swim.at(leading)).distanceTo(point(breach))<.000001)
  for(let i=0;i<p.count;i++){
    const at=swim.at([p.getX(i),p.getY(i),p.getZ(i)],g.getW(i))
    assert(at[1]<.00001)
  }
  assert(swim.pose(t-1/60).at(leading)[1]<-.1)
  assert(swim.pose(t+1/60).at(leading)[1]>.1)
  mesh.dispose()
})

test('The swimming spine keeps its length and both shoulders and eyes stay attached',()=>{
  const swim=new Swim(),m=new Vector3()
  for(let i=35*60;i<51.7*60;i++){
    swim.pose(i/60)
    let length=0
    const previous=point(swim.at([axle,0,0]))
    for(let j=1;j<=60;j++){
      swim.send(m,[axle-j*9.8/60,0,0])
      length+=m.distanceTo(previous)
      previous.copy(m)
    }
    assert(Math.abs(length-9.8*size)<.01)
    assert(Math.abs(point(swim.at(eye.toArray())).distanceTo(point(swim.at(leading)))-size*eye.distanceTo(point(leading)))<.0001)
    for(const side of [-1,1]){
      for(let j=0;j<finLength;j++){
        const pos=finRest(side,Math.max(0,(j-.5)/(finLength-1)))
        const current=finBase(side)+j
        const root=j===0?0:current-1
        assert(point(swim.at(pos,root)).distanceTo(point(swim.at(pos,current)))<1e-5)
      }
    }
  }
})

test('The camera passes below the fin then reveals the whole animal in both formats',()=>{
  const swim=new Swim(),camera=new PerspectiveCamera(65,1,.08,900)
  const m=singer(),{position:p,guide:g}=m.attributes,pt=new Vector3()
  let distance=Infinity
  for(const a of [16/9,9/16]){
    for(let i=35*60;i<=50.5*60;i+=3){
      const t=i/60
      swim.pose(t)
      place(camera,t,a)
      for(let j=0;j<p.count;j+=31){
        swim.send(pt,[p.getX(j),p.getY(j),p.getZ(j)],g.getW(j))
        distance=Math.min(distance,pt.distanceTo(camera.position))
        if(t>=42.8){
          pt.project(camera)
          assert(Math.abs(pt.x)<.931&&Math.abs(pt.y)<.931,`clipped the singer at ${t}`)
        }
      }
    }
  }
  assert(distance>3.32&&distance<3.64)
  m.dispose()
})
