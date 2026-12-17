import assert from 'node:assert/strict'
import test from 'node:test'
import {flight,glassTime,lit,glintTime,total,opus,keyContact} from '../src/april/glassMotion.ts'
import {glassCamera} from '../src/april/glass.ts'
import {april} from '../src/april/timing.ts'

const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0)
const views=[[320,568],[390,844],[768,1024],[1000,894],[1000,892],[1440,810],[1920,720]]

test('the second test starts from zero and every reflection follows the recorded score',()=>{
  assert.deepEqual(opus.map(t=>april.glass+t),[177.60,178.02])
  assert.equal(lit(opus[1]),0)
  assert.equal(april.glass+glintTime(1),180.50)
  assert.equal(april.glass+glintTime(total),183.20)
  assert.equal(april.glass+keyContact,189.87)
  assert.equal(total,181)
  for(let n=1;n<=181;n++){
    const t=glintTime(n)
    assert.equal(lit(t-1e-5),n-1)
    assert.equal(lit(t),n)
    assert.equal(lit(t+.00001),n)
  }
  assert.equal(lit(16),181)
})

test('all four wings rotate on rigid axes and clear the caption through takeoff and landing',()=>{
  for(let i=0;i<=24*60;i++){
    const t=i/60,f=flight(t)
    for(const sign of [-1,1]){
      for(const hind of [true,false]){
        const {along:x,axis:y,normal:z}=f.plane(sign,hind)
        for(const axis of [x,y,z])assert.ok(Math.abs(dot(axis,axis)-1)<1e-9)
        for(const pair of [[x,y],[x,z],[y,z]])assert.ok(Math.abs(dot(...pair))<1e-9)
        // Hull landmarks in the coordinates of the production drawing.
        const tips=hind?[[309,311],[318,161],[81,200]]:[[440,-291],[438,-236],[334,-75]]
        for(const [u,v] of tips){
          const world=d=>f.size*(sign*30*f.base[d]+v*y[d]+sign*(u-30)*x[d])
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
