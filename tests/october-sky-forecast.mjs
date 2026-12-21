import {test} from 'node:test'
import assert from 'node:assert/strict'
import {at} from '../src/september/stage.ts'
import {survey} from '../src/october/sky/observatory.ts'
import {deepMind,gfs,isaias,gulfFrame} from '../src/october/sky/weather.ts'

test('The two 7 October 18 UTC forecasts stay separate from the observed track to Destin',()=>{
  // NHC AL092026, ATCF advisories AVNI and GDMI vs BEST. The observed
  // track also includes the precise 01:30 UTC coastal crossing.
  for(const path of [gfs,deepMind,isaias]){
    assert.deepEqual(path(0),isaias(0))
    for(let i=1;i<=100;i++)assert.ok(path(i/100)[1]<path((i-1)/100)[1])
  }
  const plot=(n,w)=>[595+(865-w)*3.43,103+(304-n)*3.8]
  assert.deepEqual(gfs(0),plot(225,933))
  assert.deepEqual(gfs(48/60),plot(276,882))
  assert.deepEqual(deepMind(48/60),plot(281,874))
  assert.deepEqual(isaias(48/55.5),plot(285,871))
  assert.deepEqual(isaias(1),[595,103])
  for(const h of [12,24,36,48,54]){
    const [x,y]=isaias(h/55.5)
    const error=path=>Math.hypot(path(h/60)[0]-x,path(h/60)[1]-y)
    assert.ok(error(deepMind)<error(gfs))
  }
  assert.ok(gfs(1)[0]<deepMind(1)[0]&&deepMind(1)[0]<isaias(1)[0])
})

const screens=[[320,568],[390,844],[768,1024],[1024,1024],[1024,900],[1024,768],[844,390],[1280,720],[2560,1080]]
test('The forecast endpoints and the landfall stay in view alongside the captions',()=>{
  for(const [w,h] of screens)for(let t=37.14;t<42.91;t+=.05){
    const {frame,em,leaders,landfallY}=gulfFrame(w,h,t),portrait=w/h<1.12
    for(const path of [gfs,deepMind,isaias]){
      const [x,y]=at(frame,...path(1))
      assert.ok(x/w>(portrait?.02:.43)&&x/w<.96)
      assert.ok(y/h>(portrait?.37:.045)&&y/h<.86)
    }
    for(const {x,end} of leaders){
      const [u,v]=at(frame,x,end[1])
      const pad=3*em/frame.width
      assert.ok(u/w-pad>(portrait?.02:.43)&&u/w+pad<.98)
      assert.ok(v/h>(portrait?.37:.045)&&v/h<.86)
    }
    if(t>=40.71){
      const [right,top]=at(frame,isaias(1)[0]+5.25*em,landfallY-1.74*em)
      assert.ok(top/h>(portrait?.36:.09)&&right/w<.95)
      assert.ok(landfallY+.85*em<deepMind(1)[1]-3.85)
    }
    assert.ok(em*w/frame.width>=14)
  }
})

test('GALEX starts with the entire gap missing and fills it only once',()=>{
  for(let y=160;y<=360;y+=2){
    // The irregular strip and all six star masks lie between x=300 and 700.
    let previous=-Infinity
    for(let t=43;t<=53;t+=.05){
      const x=survey(t).front(y)
      assert.ok(x>=previous)
      if(t<=46.58)assert.ok(x<300)
      if(t>=50.15)assert.ok(x>700)
      previous=x
    }
  }
  assert.ok(survey(48.19).front(294)<516)
  assert.ok(survey(48.48).front(294)>516)
})
