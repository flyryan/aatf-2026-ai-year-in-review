import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bookView,trajectory} from '../src/october/sky/notebook.ts'
import {graphiteTip,markTime,point,square} from '../src/october/sky/pencil.ts'

test('the notebook remains open through the score, then closes on its hinge and clears the monitor',()=>{
  for(const [w,h] of [[320,780],[412,884],[740,822],[960,810],[1920,1080],[2060,768]]){
    const view=t=>bookView(w,h,t)
    assert.equal(view(61.85).open,0)
    assert.equal(view(62.56).open,1)
    assert.equal(view(70.28).open,1)
    assert.ok(view(70.27).size>view(69.3).size)
    assert.ok(Math.abs(view(70.72).axis)<1e-10)
    for(let t=70.28;t<71.16;t+=1/60){
      const {axis,rise}=view(t)
      assert.ok(Math.abs(axis**2+rise**2-1)<1e-9)
      assert.ok(view(t+.01).axis>=axis)
    }
    assert.equal(view(71.16).open,0)
    const last=view(71.71)
    assert.ok(last.y-180*last.size>h)
  }
})

test('The missed problem follows the published log plot, including the sharp rise at t=1',()=>{
  // TheoPhysEval, figure 5. Horizontal axis 0 to 5, vertical 10^-7 to 10^8.
  let [last]=trajectory(0)
  for(let i=0;i<=1000;i++){
    const [x,y]=trajectory(i/1000)
    assert.ok(x>=last&&x<=5)
    assert.ok(y>=-7&&y<=8)
    last=x
  }
  for(const [u,time,log] of [[0,0,-5.1],[.13,1,-5.94],[.34,1,.68],
    [.52,2,2.1],[.68,3,4.03],[.85,4.11,6.04],[1,5,7.68]]){
    const [x,y]=trajectory(u)
    assert.ok(Math.abs(x-time)<.01&&Math.abs(y-log)<.02)
  }
})

test('All 50 answers fit on the right page with the 49 checks in five audible bursts',()=>{
  const positions=new Set()
  for(let i=0;i<50;i++){
    const [x,y]=square(i)
    positions.add([x,y].join(','))
    assert.ok(x-7.5>11&&x+7.5<186&&y-10.4>-85&&y+10.4<75)
    const stroke=markTime(i)
    if(i%10===0)assert.ok(Math.abs(stroke-[63.32,64.34,65.36,66.38,67.40][i/10])<1e-9)
    else if(i!==49)assert.ok(Math.abs(stroke-markTime(i-1)-.082)<1e-9)
    const start=point(i,0),end=point(i,1)
    assert.deepEqual(graphiteTip(stroke),start)
    if(i<49){
      assert.ok(start[0]<x&&end[0]>x&&end[1]<y)
      assert.deepEqual(graphiteTip(stroke+.052),end)
    }else{
      assert.equal(stroke,68.22)
      assert.ok(start[0]<x&&end[0]<x&&end[1]>y)
      assert.deepEqual(graphiteTip(stroke+.179),end)
    }
  }
  assert.equal(positions.size,50)
})

test('The pencil returns above each row and rests clear of the score',()=>{
  for(let i=9;i<49;i+=10){
    const [x,y]=graphiteTip((markTime(i)+.052+markTime(i+1))/2)
    assert.ok(x>90&&x<110)
    assert.ok(y<square(i)[1])
  }
  assert.deepEqual(graphiteTip(69.14),[197,139])
})
