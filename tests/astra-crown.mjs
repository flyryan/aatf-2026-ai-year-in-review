import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {towers,palace,birth} from '../src/astra/turrets.ts'
import {Swim} from '../src/astra/swim.ts'
import {jointAt} from '../src/astra/body.ts'
import {hits,pitches} from '../src/astra/cues.ts'
import {place,point} from '../src/astra/route.ts'

test('The five towers form on the first phrase and answer the second in rising order',()=>{
  assert.deepEqual(pitches.crown,pitches.reply)
  assert.deepEqual(towers.map(t=>t.appear),hits.crown)
  assert.deepEqual(towers.map(t=>t.flash),hits.song)
  for(const [j,t] of towers.entries()){
    assert.equal(birth(t.x,t.top,t.z,t),t.appear)
    assert(!j||t.top>towers[j-1].top)
    assert.equal(Math.round((t.appear-hits.crown[0])*10),Math.round((hits.glass[j]-hits.glass[0])*10))
  }
})

test('Each spire remains rigid, rooted and inside the picture through the bank',()=>{
  const mesh=palace()
  const {position:p,normal:n,fix:f}=mesh.attributes
  assert(p.count===f.count&&p.count===n.count)
  for(const attr of [p,n,f])assert(attr.array.every(Number.isFinite))
  for(const tower of towers){
    const heights=[]
    for(let j=0;j<p.count;j++){
      if(Math.abs(tower.flash-f.getY(j))>.00001)continue
      heights.push(p.getY(j))
      assert(Math.abs(jointAt(tower.x)-f.getX(j))<1e-6)
    }
    assert(Math.min(...heights)<1&&Math.max(...heights)>=tower.top)
  }
  const camera=new PerspectiveCamera(),body=new Swim()
  for(const ratio of [16/9,9/16,1,2.168]){
    for(let frame=42*60;frame<=49.5*60;frame+=3){
      const t=frame/60
      body.pose(t)
      place(camera,t,ratio)
      for(const {appear,x,z,top} of towers)if(t>=appear){
        const tip=point(body.at([x,top,z])).project(camera)
        assert(Math.abs(tip.x)<.8&&Math.abs(tip.y)<.85&&tip.z<1)
      }
    }
  }
  mesh.dispose()
})

import {departures} from '../src/astra/arcs.ts'

test('Each shooting star leaves the moving spire, then follows its own arc over the far bank',()=>{
  const notes=departures(),body=new Swim()
  assert.deepEqual(notes.map(f=>f.flash),hits.song)
  for(const [i,{flash,comet}] of notes.entries()){
    const {x,top,z}=towers[i]
    body.pose(flash)
    assert.deepEqual(comet(0),body.at([x,top,z]))
    const [ox,oy]=comet(0)
    for(let j=1;j<=120;j++){
      const [px,py,pz]=comet(j/120)
      assert(py>oy&&pz<comet((j-1)/120)[2])
      assert(i%2?px>ox:px<ox)
    }
    assert(comet(1)[2]<-363)
  }
})
