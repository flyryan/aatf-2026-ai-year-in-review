import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {ticks} from '../src/october/people/ledger.ts'
import {signals,glass} from '../tools/june-globe.mjs'
import {marks,listen,hz} from '../tools/navier-portal.mjs'
import {decode,slice,level,correlation,strongestEdge,edges,balance,note} from './lib/audio.mjs'

const player='public/november/review.m4a'
const sheet=month=>JSON.parse(readFileSync('art/'+month+'/cues.json','utf8'))
const balanceDb=x=>10*Math.LOG10E*balance(x)

test('Five Eyes plays all five warnings and the light travels around the glass spiral',()=>{
  const keys=[59,66,64,67,71]
  assert.equal(signals.length,keys.length)
  assert.equal(glass.length,37)
  for(const file of ['public/june/score.m4a',player]) {
    const globe=decode(file,374+78,14)
    for(const [i,{at}] of signals.entries()) {
      const t=at-78
      const before=note(slice(globe,t-.21,t-.02),keys[i])
      const strike=note(slice(globe,t,t+.186),keys[i])
      assert.ok(strike>-31 && strike>before+1.5,file+' warning at '+at)
    }
    const panels=glass.map(({at})=>slice(globe,at-78,at-78+.089))
    assert.ok(correlation(glass.map(p=>p.x),panels.map(balance))>.76,file+' spiral')
    // The seal in the middle should be the sole prominent click.
    const end=glass.at(-1).at-78
    const seal=strongestEdge(slice(globe,end-.04,end+.04))
    assert.ok(Math.abs(seal.offset-.04)<.01 && seal.peak>.16,file+' seal')
    for(const panel of panels.slice(0,-1)) assert.ok(strongestEdge(panel).peak<.88*seal.peak)
  }
})

test('The current crosses the camera, submerges, breaks the surface and circles the rail',()=>{
  const {bpm,start,beats,shots}=sheet('september')
  const passage=start+shots.find(s=>s.id==='navier').bar*beats*60/bpm
  const {open,through,surfaceTime,settled}=marks
  const reference=decode('public/september/score.m4a',24,10)
  const routes=[[1920,1080],[390,844]].map(([w,h])=>({w,h,route:listen(w,h)}))
  for(const month of ['september','october','november']) {
    const mix=decode('public/'+month+'/review.m4a',passage+24,10)
    assert.ok(correlation(mix,reference)>.983,month+' portal')
    const spray=t=>slice(mix,t-24,t-24+.19)
    // The passing crest leads the camera down. As we clear the lens,
    // the pool gives way to the sound of the air on the outside of the turn.
    for(const {w,h,route} of routes) {
      const eye=t=>route[Math.round((t-marks.start)*hz)]
      for(const t of [open-.38,open+.01,through+.27,surfaceTime+.33,settled-.96]) {
        const {crest,orbit}=eye(t+.095)
        const side=t<surfaceTime?crest:orbit-.5
        assert.ok(Math.sign(side)*balanceDb(spray(t))>2,month+' at '+t+' on '+w+'x'+h)
      }
      assert.ok(eye(surfaceTime-.16).air<.1 && eye(surfaceTime+.16).air>.9)
    }
    const submerged=level(edges(spray(surfaceTime-.18)))
    assert.ok(level(edges(spray(open+.01)))>submerged+6)
    assert.ok(level(edges(spray(surfaceTime+.02)))>submerged+2)
    for(let t=marks.start;t<settled;t+=.1) {
      const band=slice(mix,t-24,t-24+.1)
      assert.ok(level(band,true)>level(band)-4,month+' mono at '+t)
    }
  }
})

test('Each date folds on its hinge, with the same quiet left-hand calendar',()=>{
  const {start,shots}=sheet('october')
  const php=shots.find(s=>s.id==='php')
  assert.equal(ticks.length,4)
  for(const file of ['public/october/review.m4a',player]) {
    const dates=decode(file,start+php.start,5)
    for(const t of ticks) {
      const at=t-php.stage
      const turn=slice(dates,at-.04,at+.04)
      assert.ok(Math.abs(strongestEdge(turn).offset-.04)<.009,'Flap at '+t)
      const wing=slice(dates,at,at+.075)
      assert.ok(balanceDb(wing)<-.42 && level(edges(wing))< -31,'Catch at '+t)
    }
  }
})
