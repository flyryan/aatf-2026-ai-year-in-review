import test from 'node:test'
import assert from 'node:assert/strict'
import {retrieve,upper,lower,bin,stand,contact,release,impact} from '../src/september/reach.ts'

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
