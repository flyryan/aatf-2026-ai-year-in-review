import test from 'node:test'
import assert from 'node:assert/strict'
import {arcticFrame,curtainEdge} from '../src/october/sky/aurora.ts'
import {at} from '../src/september/stage.ts'
import {pennant,origins,timeFor,center} from '../src/october/ribbons.ts'
import {fabric,hem} from '../src/october/polar.ts'
import {doorway,instruments} from '../src/october/comparison.ts'
import {change,folioPose} from '../src/october/folio.ts'
import {cover} from '../src/october/folder.ts'

test('one volume leads the other 49, each ribbon anchored to its own spine',()=>{
  assert.equal(origins.length,50)
  assert.equal(new Set(origins.map(o=>o.join(','))).size,50)
  assert.ok(Math.abs(timeFor(center)-177.35)<1e-8)
  assert.equal(origins.filter((_,i)=>pennant(i,177.95,0).out>0).length,1)
  for(const [i,[x,y]] of origins.entries()){
    for(let t=177.31;t<182.68;t+=.17){
      const p=pennant(i,t,0)
      assert.equal(x,p.x)
      assert.equal(y,p.y)
    }
    const {out,y:tip}=pennant(i,181.15,1)
    assert.equal(out,1)
    assert.ok(tip>y&&tip<54)
  }
})
test('the cover hides the switch to Skunky’s desk even on a wide or tall display',()=>{
  for(const [w,h] of [[320,768],[393,873],[1024,822],[1024,576],[2160,820]]){
    const {x,y,unit,ratio}=folioPose(w,h,change-.02)
    assert.ok(x-82*unit*ratio<0&&x+82*unit*ratio>w)
    assert.ok(y-104*unit<0&&y+104*unit>h)
    // From here on the cover lies in the space of the desk.
    const before=folioPose(w,h,change-1e-6)
    for(const t of [change,change+.02]){
      const {f,big}=folioPose(w,h,t),[a,b,d,e]=cover(f,big,t)
      assert.ok(Math.max(a[0],e[0])<0&&Math.min(b[0],d[0])>w&&Math.max(a[1],b[1])<0&&Math.min(d[1],e[1])>h)
      if(t===change)assert.ok(Math.hypot(a[0]-(before.x-90*before.unit),a[1]-(before.y-120*before.unit))<1)
    }
    for(const t of [203.91,204.1,204.44]){
      const {frame}=doorway(w,h,t-10)
      const angle=2*Math.PI*(instruments[1].score/100-.25)
      const [x,y]=at(frame,655+119*Math.cos(angle),357+119*Math.sin(angle))
      const [X,Y]=hem(w,h,t)(0)
      assert.ok(Math.hypot(X-x,Y-y)<.1)
    }
  }
})

test('the signal leaves the science dial and joins the moving edge of the northern lights',()=>{
  for(const [w,h] of [[390,844],[1280,720],[1024,915],[2090,768]]){
    const opened=hem(w,h,203.91)
    assert.deepEqual(opened(0),fabric(w,h,203.91,0))
    for(const t of [205.94,206.16,206.37]){
      const curve=hem(w,h,t),frame=arcticFrame(w,h,t).f
      for(let i=0;i<=8;i++){
        const p=i/8, x=514+423*p
        const target=at(frame,x,curtainEdge(x,t)-11)
        const pos=curve(p)
        assert.ok(Math.hypot(pos[0]-target[0],pos[1]-target[1])<.01)
      }
    }
  }
})
