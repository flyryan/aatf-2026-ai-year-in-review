import test from 'node:test'
import assert from 'node:assert/strict'
import {shots,start,at,length,end,still,shotAt,inserts,cityInsert,linkInsert,presentation,stageTime,stageStill} from '../src/november/timing.ts'
import cues from '../art/november/cues.json' with {type:'json'}
import feature from '../art/riemann/edit.json' with {type:'json'}
import flight from '../art/november/flight.json' with {type:'json'}
import {view} from '../src/riemann/light.ts'
import {flyby,travel} from '../src/riemann/causeway.ts'
import {beacon} from '../src/riemann/crown.ts'
import {stageTime as featureTime} from '../src/riemann/interview.ts'
import {flight as depart} from '../src/november/finale/whirl.ts'

test('November has one uninterrupted feature between two runs of short stories',()=>{
  assert.equal(start,1172)
  assert.equal(start,cues.start)
  assert.equal(start+end,length)
  assert.equal(end,368)
  assert.equal(shots.length,31)
  assert.deepEqual([...new Set(shots.map(x=>x.option))].sort((a,b)=>a-b),
    [...Array.from({length:25},(_,i)=>i+1),27,33,38,45])
  assert.equal(at.riemann,114)
  assert.equal(at.unforced-at.riemann,feature.duration+cityInsert.seconds)
  assert.equal(at.return-at.departure,234)
  assert.equal(at.neon-at.hydrogen,39)
  assert.equal(at.link,334)
  assert.equal(at.putt,342)
  assert.equal(flight.cup,323.4)
  assert.equal(flight.pizzas.length,9)
  assert.ok(presentation(flight.droplets.at(-1))<end)
})

test('The extra bars keep the skiff moving and the new vortex on the spire',()=>{
  const end=at.riemann+feature.duration
  assert.equal(at.unforced-end,4)
  for(let f=0;f<240;f++){
    const t=featureTime(feature.duration+f/60)
    assert.ok(travel(t+1/60)>travel(t))
  }
  for(const [w,h] of [[390,844],[960,960],[1024,900],[1920,1080],[2432,880]]){
    const v=view(w,h)
    assert.equal(depart(w,h,stageTime(at.unforced-1)).zoom,1)
    assert.ok(depart(w,h,stageTime(at.unforced-.5)).zoom>1.1)
    for(let f=-60;f<=96;f++){
      const time=at.unforced+f/60
      const [x,y]=flyby(featureTime(time-at.riemann),v).pixel(beacon)
      const exit=depart(w,h,stageTime(time))
      assert.ok(Math.abs(x*v.q*exit.zoom+exit.dx-exit.x)<1e-6)
      assert.ok(Math.abs(y*v.q*exit.zoom+exit.dy-exit.y)<1e-6)
      assert.ok(exit.dx<=1e-6&&exit.dy<=1e-6)
      assert.ok(w*exit.zoom+exit.dx>=w-1e-6&&h*exit.zoom+exit.dy>=h-1e-6)
    }
  }
})

test('The four inserts keep the film and existing contact timings in lockstep',()=>{
  assert.deepEqual(inserts.map(e=>e.start),[64,278,297.5,333.6])
  for(const {at:s,start,seconds} of inserts){
    assert.equal(stageTime(start-.25),s-.25)
    for(const offset of [0,.33,seconds*.625,seconds])assert.equal(stageTime(start+offset),s)
    assert.equal(stageTime(start+seconds+.25),s+.25)
  }
  for(let i=0;i<=340*60;i++)assert.ok(Math.abs(stageTime(presentation(i/60))-i/60)<1e-9)
  for(const shot of shots){
    if(shot.id==='link'){
      assert.equal(stageTime(shot.start+shot.hold),linkInsert.at)
      assert.equal(still(shot.start),at.link+shot.hold)
    }else assert.equal(stageStill(stageTime(shot.start)),stageTime(shot.start+shot.hold))
  }
  assert.equal(stageTime(end),340)
  assert.equal(presentation(flight.cup),351.4)
})

test('each still belongs to the same shot for a direct seek or an uninterrupted crossing',()=>{
  assert.equal(shots[0].start,0)
  const ids=new Set()
  for(const [i,s] of shots.entries()){
    assert.ok(!ids.has(s.id),s.id)
    ids.add(s.id)
    const last=(shots[i+1]?.start??end)-1/60
    assert.ok(s.hold>0&&s.start+s.hold<=last,s.id)
    for(const t of [s.start,s.start+.25,last]){
      assert.equal(shotAt(t),i)
      assert.equal(still(t),s.start+s.hold)
      assert.equal(shotAt(still(t)),i)
    }
  }
  assert.equal(still(end),at.lab+shots.at(-1).hold)
})
