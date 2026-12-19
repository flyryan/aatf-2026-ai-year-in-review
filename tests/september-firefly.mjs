import test from 'node:test'
import assert from 'node:assert/strict'
import {bend,strike} from '../src/september/cage.ts'
import {flight} from '../src/september/firefly.ts'

test('both cage rods are straight, continuous and fixed at the hoops until impact',()=>{
  for(const side of [-1,1]){
    const top=bend(strike,side,false,0),bottom=bend(strike,side,true,0)
    for(const t of [116,117.8,119.7,119.78,strike]){
      assert.deepEqual(bend(t,side,true,1),bend(t,side,false,1))
      for(const lower of [false,true]){
        for(const u of [0,.25,.5,.75,1])assert.equal(bend(t,side,lower,u)[0],top[0])
      }
    }
    for(const t of [119.85,120.1,120.4,121.7]){
      assert.deepEqual(bend(t,side,false,0),top)
      assert.deepEqual(bend(t,side,true,0),bottom)
    }
    assert.ok(bend(120.24,side,true,1)[1]-bend(120.24,side,false,1)[1]>120)
  }
})

test('the head strikes the left rod, recoils, then leads the folded wings and tail through the opening',()=>{
  const [a,b]=bend(strike,-1,false,1)
  const nose=t=>flight(t).world([16,0,0])
  const [x,y,z]=nose(strike)
  assert.ok(Math.hypot(x-260-a/4,y-112.5-b/4,z)<.025)
  assert.ok(nose(strike-.05)[2]<-4)
  assert.ok(nose(strike+.1)[2]<-1)
  let crossings=0
  for(const part of [f=>[16,0,0],f=>[6,0,0],f=>f.wing(1,1,.5),f=>f.wing(-1,1,.5),f=>[-22,0,0]]){
    let last=-1
    for(let i=0;i<126;i++){
      const f=flight(119.96+i*.004)
      const [px,py,pz]=f.world(part(f))
      if(last<0&&pz>=0){
        crossings++
        assert.ok(px>377&&px<417&&py>173&&py<204)
      }
      last=pz
    }
  }
  assert.equal(crossings,5)
})

test('the flyby keeps its silhouette in three dimensions while both wing hinges stay on the shell',()=>{
  for(let i=0;i<=380;i++){
    const f=flight(116+i/50)
    for(const s of [-1,1])assert.deepEqual(f.wing(s,0,0),[5.7,-2.23,3.52*s])
    const tip=f.world([-22,0,0]),nose=f.world([16,0,0])
    assert.ok(Math.abs(Math.hypot(...tip.map((x,j)=>x-nose[j]))-38)<1e-9)
  }
  assert.ok(flight(120.32).eye[0]>.95)
  assert.ok(flight(121.15).eye[2]>.7)
  assert.ok(flight(121.88).eye[0]<-.93)
})
