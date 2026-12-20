import test from 'node:test'
import assert from 'node:assert/strict'
import {folders,papers,manuscript} from '../src/october/catalogue.ts'
import {aperture,crane,deskCamera,opening,crown} from '../src/october/cupola.ts'
import {pose} from '../src/october/manuscripts.ts'
import {ignition} from '../src/october/light.ts'
import {at} from '../src/september/stage.ts'

const screens=[[320,780],[412,884],[740,822],[960,810],[1920,1080],[2060,768]]

test('the release counts individual manuscripts inside the numbered October 6 folders',()=>{
  assert.deepEqual(folders.slice(0,3),[['001',1],['002',3],['003',3]])
  assert.equal(folders.length,372)
  assert.equal(papers.length,722)
  assert.equal(new Set(papers.map(p=>p.seed)).size,722)
  assert.equal(folders.at(-1)[0],'377')
  const skip=Array.from({length:377},(_,i)=>i+1).filter(n=>!folders.some(([id])=>+id===n))
  assert.deepEqual(skip,[45,61,70,123,163])
  assert.deepEqual([1,2,3,4].map(k=>folders.filter(([,n])=>n===k).length),[205,96,36,13])
})
test('one moving page per slot spells out the number across the entire held beat',()=>{
  assert.equal(new Set(papers.map(p=>p.slot)).size,papers.length)
  assert.deepEqual([-1,0,1].map(n=>papers.filter(p=>Math.round(p.slot.x/2.4)===n).length),[210,256,256])
  for(const t of [17.8,18.3,18.72,18.94]){
    for(const [w,h] of screens){
      const cam=crane(w,h,t)
      const leaves=papers.map(p=>pose(p,t,cam))
      for(const {leaf,at,radius:r} of leaves){
        assert.equal(leaf.alpha,1)
        assert.equal(leaf.set,1)
        assert.equal(leaf.lift,0)
        assert.ok(at.x-r>w*(w/h<1.12?.041:.44)&&at.x+r<w*.99)
        assert.ok(at.y-r>h*(w/h<1.12?.415:.211)&&at.y+r<h*.86)
      }
      // Adjacent centres must remain distinct, including during the
      // ripple that passes along the thousands of little paper edges.
      if(w!==1920)continue
      for(let i=0;i<leaves.length;i++)for(let j=i+1;j<leaves.length;j++){
        const a=leaves[i],b=leaves[j]
        const d=Math.max(Math.abs(a.at.x-b.at.x),.8*Math.abs(a.at.y-b.at.y))
        assert.ok(d>.475*(a.radius+b.radius))
      }
    }
  }
})

test('the three leaves of 003 take off from the actual desk, clear the face and reunite in the lens',()=>{
  const leads=papers.filter(p=>p.hero)
  assert.equal(leads.length,3)
  for(const [w,h] of screens)for(const p of leads){
    const desk=deskCamera(w,h,p.release),first=crane(w,h,p.release)
    const contact=pose(p,p.release,first)
    const [x,y]=at(desk,589,613+1.3*p.k)
    assert.ok(Math.hypot(contact.at.x-x,contact.at.y-y)<1e-6)
    for(let i=1;i<=30;i++){
      const t=p.release+i/30
      const f=deskCamera(w,h,t)
      const {at:m,radius:r}=pose(p,t,crane(w,h,t))
      const u=m.x*f.width/w+f.left,v=m.y*f.width/w+f.top
      if(v>203&&v<429)assert.ok(u+.51*r*f.width/w<554)
    }
    const t=22.11
    const center=pose(p,t,crane(w,h,t))
    const [u,v]=at(aperture(w,h,t),500,371)
    assert.ok(Math.hypot(center.at.x-u,center.at.y-v)<1e-6)
  }
})
test('719 other manuscripts fly through the opening and recede, never hitting the brasswork',()=>{
  const cloud=papers.filter(p=>!p.hero)
  assert.equal(cloud.length,719)
  for(const p of cloud){
    let crossing=0,last=manuscript(p,19.42)
    for(let i=1;i<=128;i++){
      const m=manuscript(p,19.42+i/60)
      if(m.y>=crown&&last.y<crown){
        assert.ok(Math.hypot(m.x,m.z)+m.width<opening)
        assert.equal(m.alpha,1)
        crossing++
      }
      last=m
    }
    assert.equal(crossing,1)
    assert.ok(last.y>crown*2&&last.alpha===0)
  }
})

test('the moving roof registers with the fixed brass aperture at the shot boundary',()=>{
  for(const [w,h] of screens){
    const eye=crane(w,h,21),f=aperture(w,h,21)
    for(let i=0;i<32;i++){
      const a=Math.PI*2*i/32
      const projected=eye.ring(a,opening,crown)
      const [x,y]=at(f,500+345.7*Math.sin(a),371+335.2*Math.cos(a))
      assert.ok(Math.hypot(projected.x-x,projected.y-y)<1e-6)
    }
  }
})
test('the two-beat sweep lights every page when it is in its place',()=>{
  for(const p of papers){
    const t=ignition(p)
    assert.ok(t>p.settle&&t<p.leave)
    assert.ok(t>=17.76&&t<=18.64)
    const lit=manuscript(p,t)
    assert.equal(lit.alpha,1)
  }
})

test('the lamp and folder stay on the same desk and clear the controls on wide and narrow screens',()=>{
  for(const [w,h] of screens){
    const f=deskCamera(w,h,14.07)
    const fraction=(x,y)=>[(x-f.left)/f.width,(y-f.top)/f.width*w/h]
    const [x,y]=fraction(593,638)
    assert.ok(x>.44&&x<.93&&y<.9)
    const [face,forehead]=fraction(689,224)
    assert.ok(face<.89&&forehead>(w/h<1.12?.39:.1))
    for(let i=0;i<148;i++){
      const shot=deskCamera(w,h,11+i/30)
      assert.ok(shot.left+shot.width<1000)
    }
  }
})
