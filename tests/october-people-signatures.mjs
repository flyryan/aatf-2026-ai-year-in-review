import test from 'node:test'
import assert from 'node:assert/strict'
import {signed,strokes,settle,writingAt} from '../src/october/people/signatures.ts'
import {letterView} from '../src/october/people/paper.ts'
import {camera} from '../src/october/people/stage.ts'
import {hub} from '../src/october/people/printer.ts'
import {at} from '../src/june/camera.ts'

test('the pen arrives over the printed windmill hub with the last row still blank',()=>{
  for(const [w,h] of [[320,780],[390,844],[820,820],[1366,768],[2048,878]]){
    for(const t of [76.6,76.81,77,77.1]){
      const pen=writingAt(t)
      assert.equal(pen.done,0)
      assert.ok(pen.lift>0&&!pen.line.length)
      const [x,y]=at(camera(w,h,...letterView(w,h,t)),...pen.tip)
      const [px,py]=hub(w,h,t)
      assert.ok(Math.hypot(x-px,y-py)<1e-6)
    }
  }
})

test('Every initial and cursive ending has a distinct contour across all eight rows',()=>{
  // Compare vertical profiles so moving, resizing or slanting a repeated
  // stroke cannot hide it. Ignore single-curve dots and crossing strokes.
  const profiles=new Set()
  for(const line of [...signed.flatMap(mark=>mark.strokes),...strokes.map(s=>s.points)]){
    if(line.length<16)continue
    const values=line.map(([,y])=>y)
    const low=Math.min(...values),span=Math.max(...values)-low
    const profile=values.map(y=>Math.round((y-low)*100/span)).join(',')
    assert.ok(!profiles.has(profile),'Repeated signature stroke near '+line[0].map(Math.round))
    profiles.add(profile)
  }
  assert.ok(profiles.size>=24)
})

test('The letter opens with seven inked rows, leaving only the final three signatures to write',()=>{
  assert.equal(signed.length,21)
  for(const mark of signed)assert.ok(mark.strokes.flat().every(([,y])=>y<515))
  assert.ok(strokes.every(s=>s.points.every(([,y])=>y>515)))
  assert.deepEqual(strokes.map(s=>Math.floor((s.points[0][0]-510)/92)),[0,0,1,2,2])
  assert.deepEqual(strokes.map(s=>[s.start,s.end]),[
    [77.76,78.11],[78.25,78.81],[79.09,80.09],[80.36,80.74],[80.87,81.48]
  ])
  assert.equal(writingAt(77).done,0)
  assert.deepEqual(writingAt(77).line,[])
})

test('The wet line ends at the nib and keeps every earlier sample, including on a backward seek',()=>{
  for(const [i,{start,end,points}] of strokes.entries()){
    assert.deepEqual(writingAt(start).tip,points[0])
    assert.deepEqual(writingAt(end).tip,points.at(-1))
    let previous=points.length
    for(let j=119;j>=0;j--){
      const {done,lift,tip,line}=writingAt(start+j*(end-start)/120)
      assert.equal(done,i)
      assert.equal(lift,0)
      assert.deepEqual(line.at(-1),tip)
      assert.ok(line.length<=previous)
      previous=line.length
      assert.deepEqual(line.slice(0,-1),points.slice(0,line.length-1))
      const [x,y]=line.at(-2),[a,b]=points[line.length-1]
      const dx=tip[0]-x,dy=tip[1]-y
      assert.ok(Math.abs(dx*(b-y)-dy*(a-x))<1e-9)
      assert.ok(dx*(a-x)+dy*(b-y)>=0&&Math.hypot(dx,dy)<=Math.hypot(a-x,b-y)+1e-9)
    }
  }
})

test('Each space, change of signature and final lift carries the nib above the page without adding ink',()=>{
  for(const [i,{end,points}] of strokes.entries()){
    const until=strokes[i+1]?.start??settle
    const [x,y]=points.at(-1),[a,b]=writingAt(until).tip
    for(let j=1;j<12;j++){
      const {done,line,tip,lift}=writingAt(end+j*(until-end)/12)
      assert.equal(done,i+1)
      assert.deepEqual(line,[])
      assert.ok(lift>0&&tip[0]>x&&tip[0]<a)
      if(j===6){
        assert.ok(Math.abs(tip[0]-(x+a)/2)<1e-9)
        assert.ok(tip[1]<(y+b)/2-5)
      }
    }
  }
  assert.equal(settle,81.95)
  assert.deepEqual(writingAt(settle),writingAt(83.78))
})

test('The camera keeps the signing tip clear of captions and controls, then holds the full letter',()=>{
  for(const [w,h] of [[320,698],[390,844],[712,1024],[900,900],[1140,1000],[1366,768],[2048,878]]){
    for(let i=0;i<=360;i++){
      const t=77+i/60,{tip:[x,y]}=writingAt(t)
      const {left,top,width}=camera(w,h,...letterView(w,h,t))
      const u=(x-left)/width,v=(y-top)*w/h/width
      assert.ok(u>=(w/h<1.12?.05:.48)&&u<.95&&v>.41&&v<.9)
    }
    assert.deepEqual(letterView(w,h,settle),letterView(w,h,83.78))
  }
})
