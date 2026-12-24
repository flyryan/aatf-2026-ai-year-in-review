import assert from 'node:assert/strict'
import test from 'node:test'
import {cues,speed,way,clacks,lamps,lights} from '../src/december/slowdown.ts'
const near=(a,b,by=.002)=>Math.abs(a-b)<=by
test('the train goes forward all the time, slows down once, and never stops',()=>{
  for(let t=-.2,s=way(t),v=speed(t);t<12.4;){
    t+=1/60
    const s1=way(t),v1=speed(t)
    assert.ok(s1>s,'forward at '+t.toFixed(2));assert.ok(v1<=v+1e-9,'no faster at '+t.toFixed(2))
    s=s1;v=v1
  }
  assert.equal(speed(cues.brake[0]),1)
  assert.ok(near(speed(12),cues.rest,1e-9)&&cues.rest>.25)
})
test('what the picture covers is what the speed says',()=>{
  const top=(way(1)-way(0))
  for(let t=.1;t<12;t+=.1)assert.ok(near((way(t+.01)-way(t-.01))/.02/top,speed(t),.004),'at '+t.toFixed(1))
})
test('rail joints lie on the music, and on every beat once the train rolls evenly',()=>{
  for(const t of [0,1.6,3.2,4.8])assert.ok(clacks.some(c=>near(c,t)),'joint at '+t)
  const after=clacks.filter(t=>t>4.79)
  after.forEach((t,i)=>assert.ok(near(t,4.8+.4*i),'beat '+t))
  assert.ok(after.at(-1)>=12)
})
test('between two joints passes ever more time',()=>{
  const gaps=clacks.slice(1).map((t,i)=>t-clacks[i])
  gaps.slice(1).forEach((g,i)=>assert.ok(g>=gaps[i]-.0003))
  assert.ok(near(gaps.at(-1)/gaps[0],3,.01))
})
test('fewer than two lamps a second, and their light goes from the front window to the side',()=>{
  lamps.slice(1).forEach((t,i)=>assert.ok(t-lamps[i]>.5))
  const from=Math.ceil(lamps[7]*60),span=Math.round((lamps[8]-lamps[7])*60),peak=k=>{
    let best=0,at=0
    for(let i=0;i<span;i++){const v=lights((from+i)/60)[k];if(v>best){best=v;at=i}}
    return at
  }
  const [front,middle,side]=[0,1,2].map(peak)
  assert.ok((middle-front+span)%span<(side-front+span)%span)
})
