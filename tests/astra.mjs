import test from 'node:test'
import assert from 'node:assert/strict'
import {hits,pitches,duration,decay,bounce,cues,credit} from '../src/astra/cues.ts'

test('Astra stays inside a minute with sample- and frame-aligned impacts',()=>{
  assert.equal(duration,57.6)
  assert.match(credit,/GPT-6\.3 Astra.*6 hours.*on its own/)
  for(const attacks of [cues.map(([time])=>time),...Object.values(hits)]){
    for(const [j,t] of attacks.entries()){
      assert(t>=0&&t<duration)
      assert(!j||t>attacks[j-1])
      for(const rate of [30,60,48000])assert(Math.abs(t*rate-Math.round(t*rate))<1e-8)
    }
  }
  for(const [name,line] of Object.entries(pitches))assert.equal(hits[name].length,line.length)
  assert.equal(decay(0,hits.glass,1),0)
  assert.equal(decay(hits.glass[2],hits.glass,1),1)
})

test('The light on the desk rises after the contact and fades continuously',()=>{
  for(const [notes,tau] of [[hits.return,.4],[hits.reply,.57],[hits.glass,.24]]){
    for(const t of notes){
      assert(bounce(t+.065,notes,tau)>.64)
      assert(Math.abs(bounce(t+.0001,notes,tau)-bounce(t-.0001,notes,tau))<.001)
    }
    const start=notes[0]
    assert.equal(bounce(start,notes,tau),0)
    assert(bounce(start+1/60,notes,tau)<.11)
  }
})

test('The whale answers the rhythm on the glass in double time values',()=>{
  const rhythm=(p,k=1)=>hits[p].slice(0,5).map(t=>Math.round(100*(t-hits[p][0])/k))
  for(const part of ['reply','bells','song','return'])
    assert.deepEqual(rhythm(part,part==='song'?2:1),rhythm('glass'))
  assert.deepEqual(pitches.reply,pitches.song.map(n=>n+12))
  assert.deepEqual(pitches.reply,pitches.return)
})

import {baton,grip,penLength,rim} from '../src/astra/hand.ts'
import {acting,skip} from '../src/astra/performance.ts'
import {lights,catches} from '../src/astra/catch.ts'

test('Each eye follows the pencil, the rising light and the drop that changes colour',()=>{
  const highlights=(at,side)=>{
    const p=acting(at,false)
    return catches(p,side,lights(at,p.nose))
  }
  for(const near of [true,false]){
    assert.equal(highlights(2.398,near).length,0)
    assert.equal(highlights(2.4,near)[0].glow,1)
    assert.equal(highlights(6.25,near).length,2)
    assert.ok(highlights(6.25,near)[0].y<highlights(6.25,near)[1].y)
    assert.equal(highlights(7.65,near)[0].blue,0)
    assert.equal(highlights(8.32,near)[0].blue,1)
    assert.equal(highlights(54.71,near).length,0)
    const before=highlights(53.6-1e-6,near)[0],after=highlights(53.6,near)[0]
    assert.ok(Math.hypot(before.x-after.x,before.y-after.y)<.001)
    const from=highlights(53.39,near)[0].x
    assert.ok(near?from<0:from>0)
    assert.ok(after.x<0)
  }
})

test('The last drop clears the lip and eye, then lands on the moving nose on the beat',()=>{
  const start=hits.return.at(-1),end=hits.nose[0]
  const s=skip(start),e=skip(end)
  assert.deepEqual([s.x,s.y],[rim.x+36,rim.y+58])
  assert.deepEqual([e.x,e.y],acting(end,false).nose)
  let heading=-Infinity
  for(let i=0;i<=400;i++){
    const t=start+i*(end-start)/400
    const {x,y,angle:direction}=skip(t)
    assert.ok(direction>=heading)
    heading=direction
    const edge=rim.x+59-.065*Math.max(0,y-rim.y)
    assert.ok(Math.hypot(x-edge,Math.max(0,rim.y-y))>10)
    const {hx,hy,angle}=acting(t,false)
    // Far eye centre on the 820 px drawing grid.
    const a=(191-410)*.409,b=(468-768)*.409
    const px=hx+a*Math.cos(angle)-b*Math.sin(angle)
    const py=hy+a*Math.sin(angle)+b*Math.cos(angle)
    assert.ok(Math.hypot(x-px,y-py)>32)
  }
})

test('The pencil touches the glass on each attack and leaves between notes',()=>{
  assert.equal(hits.glass[0],2.4)
  for(const t of hits.glass){
    const pose=baton(t)
    assert.equal(pose.x,rim.x+63)
    assert.equal(pose.y,rim.y+17)
    assert(baton(t-.06).x>pose.x+6&&baton(t+.06).x>pose.x+6)
  }
  for(const t of hits.desk){
    assert.equal(baton(t).y,485)
    assert(baton(t-.06).y<470&&baton(t+.06).y<470)
  }
  for(let i=0;i<6*60;i++){
    const b=baton(i/60)
    assert(Math.abs(Math.hypot(b.x-b.wx,b.y-b.wy)-109)<.00001)
    assert(b.x>=rim.x+63)
  }
})

test('The paw lifts and lands on the first frame of the reel',()=>{
  const t=hits.film[0]
  assert(baton(t-.27).y<460)
  assert(baton(t).y===baton(54).y)
  assert(baton(t).x===baton(54).x)
})

test('The pencil clears the chin and the wrist never folds back past the elbow',()=>{
  const {ex,ey}=grip(baton(0))
  for(const [start,stop] of [[0,6],[54,hits.film[0]]]){
    let last
    for(let i=start*60;i<=Math.round(stop*60);i++){
      const p=baton(i/60),g=grip(p)
      const co=Math.cos(p.angle),si=Math.sin(p.angle)
      const x=p.x+g.wristX*co-g.wristY*si,y=p.y+g.wristX*si+g.wristY*co
      const forearm=g.dir+p.angle
      assert(g.roll>=0&&g.roll<=1)
      assert(p.y+penLength*si>355)
      // Leave a wrist radius of room, even when he draws the arm back.
      assert(ex-x>20)
      assert(Math.hypot(x+g.length*Math.cos(forearm)-ex,y+g.length*Math.sin(forearm)-ey)<1e-6)
      if(last)assert(Math.hypot(x-last.x,y-last.y)<6,`Wrist jumped at frame ${i}`)
      last={x,y}
    }
  }
})
