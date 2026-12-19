import test from 'node:test'
import assert from 'node:assert/strict'
import {pageLight,signature,seal} from '../src/september/accord.ts'
import {at} from '../src/september/timing.ts'

test('each writing light covers its own word and finishes at the existing check cue',()=>{
  const marks=[176.107,176.897,177.687,178.477,179.267,180.057]
  for(const [i,tap] of marks.entries()){
    const first=signature(i,tap-.417),mid=signature(i,tap-.417/2),last=signature(i,tap)
    assert.ok(Math.abs(last.tap-tap)<1e-9)
    for(const width of [21,38,74,127]){
      const end=286+Math.min(width,108)
      assert.equal(first.tip(width),286)
      assert.ok(Math.abs(mid.tip(width)-(286+end)/2)<1e-9)
      assert.equal(last.tip(width),end)
    }
  }
})

test('names hold for reading, clear the captions and leave the seal centred on the rising sun',()=>{
  const rows=Array.from({length:6},(_,i)=>signature(i,0))
  for(const w of [.39,.46,9/16,.61,.76,.88,1.1,1.12,1.55,16/9,2.67]){
    for(const {y,tap} of rows){
      assert.equal(pageLight(w,1,tap).ink(y),1)
      assert.ok(pageLight(w,1,tap+.8).ink(y)>.99)
      assert.equal(pageLight(w,1,at.sol).ink(y),0)
    }
    for(let i=0;i<120;i++){
      const t=180+i/60
      const {frame:f,ink}=pageLight(w,1,t)
      const left=(286*5/3-f.left)/f.width
      const right=(440*5/3-f.left)/f.width
      for(const y of [54,...rows.map(row=>row.y)]){
        const top=((y-6)*5/3-f.top)*w/f.width
        if(left<0||right>1)assert.equal(ink(y),0)
        if(w<1.12 && top<.057+5.5*Math.min(w*.055,.048))assert.equal(ink(y),0)
      }
      const [x,y]=seal(w,1,t)
      assert.ok(Math.abs(x/w-(w<1.12?.5:.692))<1e-8)
      assert.ok(y>.35 && y<.9)
    }
  }
})
