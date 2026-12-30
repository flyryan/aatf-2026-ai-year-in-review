import test from 'node:test'
import assert from 'node:assert/strict'
import {browser,written} from './lib/graphics.mjs'
import {retrieve,upper,lower,bin,stand,contact,release,impact} from '../src/september/reach.ts'

browser(()=>[1600,900])
const {milk}=await import('../src/september/kitchen.ts')
const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7, a+' vs '+b)

test('both robot arm segments stay rigid and the carton follows the closed grip',()=>{
  for(let frame=167*120;frame<176*120;frame++){
    const t=frame/120
    const {shoulder,elbow,wrist,carton,roll,angle}=retrieve(t)
    near(distance(shoulder,elbow),upper)
    near(distance(elbow,wrist),lower)
    if(t<contact){
      assert.deepEqual(carton,[stand[0],stand[1]-19])
    }else if(t<release){
      near(distance(wrist,carton),17)
      near(roll,angle)
    }
  }
})

test('the object releases over an open bin and accelerates until it reaches the bottom',()=>{
  for(const t of [contact,release,impact]){
    const p=retrieve(t),before=retrieve(t-1e-6)
    assert.ok(distance(p.carton,before.carton)<.001)
    assert.ok(Math.abs(p.angle-before.angle)<.001)
  }
  const start=retrieve(release),end=retrieve(impact)
  assert.equal(start.carton[0],bin[0])
  assert.ok(start.carton[1]+19<bin[1])
  assert.ok(end.carton[1]>bin[1]+52)
  for(let i=0;i<=32;i++){
    const t=release+i*(impact-release)/32
    const {carton,lid}=retrieve(t)
    assert.equal(lid,1)
    assert.ok(Math.abs(carton[0]-bin[0])<1)
    near(carton[1]-start.carton[1],(end.carton[1]-start.carton[1])*(i/32)**2)
  }
  assert.equal(retrieve(174).lid,0)
})

test('the falling carton is drawn until the front of the bin hides it, and never below the bin',()=>{
  let last
  for(let t=release;t<impact+.1;t+=1/600){
    const p=retrieve(t),turn=([x,y])=>p.carton[1]+x*Math.sin(p.angle)+y*Math.cos(p.angle)
    const {c,marks}=written(100,100);milk(c,p)
    if(marks.length){last=t;assert.ok(turn([-3,19])<bin[1]+66,'it comes out below the bin at '+t.toFixed(3))}
    // The front of the rim hangs nine below its middle.
    else assert.ok(turn([6,-24])>bin[1]+9&&turn([-8,-23])>bin[1]+9,'it goes while it can be seen at '+t.toFixed(3))
  }
  assert.ok(last>release+.4)
})
