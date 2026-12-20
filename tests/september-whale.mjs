import test from 'node:test'
import assert from 'node:assert/strict'
import {swim,waterline,reflection,crest} from '../src/september/swimming.ts'
import {air} from '../src/september/interchange.ts'

test('water and foam share the breach height until the whale clears its reflection',()=>{
  assert.equal(reflection(6.5),0)
  assert.equal(reflection(8.75),1)
  assert.equal(reflection(10.5),0)
  let last=0
  for(let i=6*60;i<=10*60;i++){
    const t=i/60,line=waterline(t)
    assert.ok(line>=last)
    assert.ok(Math.abs(crest(630,t)-line)<4.51)
    last=line
    if(t>8.8){
      const {y,size,pitch}=swim(t)
      assert.ok(y+size*(174+Math.abs(Math.sin(pitch))*290)<line)
    }
  }
})

test('the village flies right out of the shot with its flukes still swimming as the lens lifts',()=>{
  for(const [w,h] of [[390,844],[768,820],[1190,1000],[1280,720],[2560,920]]){
    let right=-Infinity,exit=false
    let lo=0,hi=0
    for(let i=630;i<=846;i++){
      const t=i/60,f=air(w,h,t),p=swim(t)
      const x=(p.x-f.left)/f.width
      const y=(p.y-f.top)/f.width*w/h
      assert.ok(x>right)
      right=x
      if(x>1&&x-300*p.size/f.width<1){
        assert.ok(y>.074&&y<.71)
        lo=Math.min(lo,p.fluke)
        hi=Math.max(hi,p.fluke)
      }
      if(x-330*p.size/f.width>1)exit=true
    }
    assert.ok(exit&&hi-lo>.33)
  }
})
