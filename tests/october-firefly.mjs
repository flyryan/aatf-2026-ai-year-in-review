import test from 'node:test'
import assert from 'node:assert/strict'
import {pageFrame} from '../src/october/firefly.ts'
import {specimen,insectScale} from '../src/october/orbit.ts'

test('October’s firefly faces into its orbit, clearing the jar even at full wingspan',()=>{
  const directions=new Set()
  for(let i=240;i<=780;i++){
    const t=i/60,fly=specimen(t)
    const {world,wing,eye}=fly
    const f=world([1,0,0]),p=world([0,0,0]),q=specimen(t+.001).world([0,0,0])
    const speed=Math.hypot(...q.map((v,j)=>v-p[j]))
    const cosine=f.reduce((s,v,j)=>s+(v-p[j])*(q[j]-p[j]),0)/speed
    assert.ok(cosine>.96)
    if(Math.abs(eye[0])>.9)directions.add(Math.sign(eye[0]))
    for(const part of [[-20,0,0],[24,1,7],wing(1,1,1),wing(-1,1,1)]){
      const [x,y,z]=world(part).map(n=>n*insectScale)
      const r=Math.hypot(x,z)
      assert.ok(Math.hypot(r,Math.min(0,y))<160,t+' s')
      assert.ok(y<148)
    }
  }
  assert.equal(directions.size,2)
})

test('The saved page expands in a single shot and fills the viewport at the library',()=>{
  for(const [w,h] of [[390,844],[1280,720],[1024,915],[2090,768]]){
    let prev=pageFrame(w,h,11.31)
    for(let step=1;step<=108;step++){
      const p=pageFrame(w,h,11.31+step*.01)
      assert.ok(p.width>=prev.width&&p.height>=prev.height)
      assert.ok(Math.abs(p.x-prev.x)<.04*w&&Math.abs(p.top-prev.top)<.04*h)
      prev=p
    }
    assert.deepEqual([prev.x,prev.top,prev.width,prev.height],[0,0,w,h])
  }
})
