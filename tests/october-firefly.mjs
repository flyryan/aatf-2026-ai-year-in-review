import test from 'node:test'
import assert from 'node:assert/strict'
import {behindGlass,pageFrame} from '../src/october/firefly.ts'
import {catchlight,refract,reflection,windowAngle} from '../src/october/glass.ts'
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

test('The cylinder bends near and far pages in opposite directions and the dome bends both axes',()=>{
  assert.deepEqual(refract(0,174,109),[0,174])
  for(let x=1;x<=132;x++){
    const [near,y]=refract(x,164,93)
    const [far,Y]=refract(x,164,-93)
    assert.equal(y,164)
    assert.equal(Y,164)
    assert.ok(far<x&&near>x)
    assert.ok(near>refract(x-1,164,93)[0]&&far>refract(x-1,164,-93)[0])
    assert.equal(refract(-x,164,93)[0],-near)
  }
  assert.ok(refract(88,-43,68)[1]<-43)
  assert.ok(refract(88,-43,-68)[1]>-43)
})

test('The moving reflection crosses two wing beats and the front browser page',()=>{
  for(const [t,span,chord] of [[5.26,.38,.427],[7.91,.28,.4]]){
    const fly=behindGlass(t)
    const [x,y]=fly.map(fly.wing(-1,span,chord))
    const [u,v]=catchlight(t)
    assert.ok(Math.hypot(500+x*insectScale-u,306+y*insectScale-v)<2)
  }
  const [x,y]=catchlight(9.76)
  assert.ok(x>447&&x<501&&y>472&&y<519)
  const a=windowAngle(9.6)
  const width=v=>reflection(a,.108,v)[0]-reflection(a,-.114,v)[0]
  assert.ok(width(306)>width(177))
})

test('Refraction stays smooth through the turn and the wingtips stay inside the front rim',()=>{
  let peak=0
  const previous=[]
  for(let i=260;i<=710;i++){
    const t=i/60,fly=behindGlass(t),raw=specimen(t)
    for(const side of [-1,1])for(let j=0;j<24;j++){
      const a=j*Math.PI/12
      const p=fly.wing(side,.5-.5*Math.cos(a),.75*Math.sin(a)+.32*(1-Math.cos(a)))
      const [x,y]=fly.map(p),[u,v]=raw.map(p)
      const r=Math.hypot(x,.937*Math.min(y,0))*insectScale
      assert.ok(r<157)
      // Isolate the glass displacement from the much faster wing beat.
      const dx=(x-u)*insectScale,dy=(y-v)*insectScale,key=j+(side>0?24:0)
      if(previous[key]){
        const [a,b]=previous[key]
        assert.ok(Math.hypot(dx-a,dy-b)<1.6)
      }
      previous[key]=[dx,dy]
      peak=Math.max(peak,Math.hypot(dx,dy))
    }
  }
  assert.ok(peak>2&&peak<6)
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
