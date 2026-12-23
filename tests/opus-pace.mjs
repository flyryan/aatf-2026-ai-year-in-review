import test from 'node:test'
import assert from 'node:assert/strict'
import {Pace} from '../src/opus/pace.ts'

// Plays some seconds at a steady frame time and returns the scale it ends on.
const play=(pace,ms,seconds,from=0)=>{
  for(let i=0;i<=seconds*1e3/ms;i++)pace.late(5e3+from*1e3+i*ms,from+i*ms/1e3)
  return pace.scale
}
test('a machine that keeps up always gets the full picture',()=>{
  assert.equal(play(new Pace,1e3/60,56),1)
  assert.equal(play(new Pace,1e3/120,56),1)
})
test('a slow laptop gets one step, within two seconds',()=>{
  assert.equal(play(new Pace,40,1.8),.72)
  assert.equal(play(new Pace,40,56),.72)
})
test('a machine without a graphics card gets both steps within six seconds',()=>{
  for(const ms of [120,200,350])assert.equal(play(new Pace,ms,6),.5,ms+' ms')
})
test('a hitch, a pause, a jump or a hidden tab changes nothing',()=>{
  const pace=new Pace;let now=5e3,t=0
  const run=(n,ms=1e3/60)=>{for(let i=0;i<n;i++){now+=ms;t+=ms/1e3;pace.late(now,t)}}
  run(120);run(2,300);run(120)
  for(let i=0;i<90;i++){now+=500;pace.late(now,t)}
  for(let i=0;i<20;i++){t=(t+17)%56;now+=400;pace.late(now,t);run(3)}
  now+=6e4;t+=1;pace.late(now,t);run(120)
  assert.equal(pace.scale,1)
})
