import {test} from 'node:test'
import assert from 'node:assert/strict'
import {service,descent,upper,zoom} from '../src/december/schedule.ts'
import {below} from '../src/december/railway.ts'
import {focus} from '../src/november/finale/stage.ts'
test('only the internal line departs, after the safety window and blade have cleared',()=>{
  let day=0
  for(let i=0;i<=800;i++){
    const t=i/60,a=service(t,false),b=service(t,true)
    if(t>=3.05){assert.equal(a.x,127);assert.equal(a.blade,1)}
    if(b.x>131){assert.equal(b.blade,0);assert.equal(b.signal,0);assert.equal(b.day,14)}
    if(b.day>0)assert.ok(descent(t)>.99)
    assert.ok(b.day>=day&&b.day<=14);day=b.day
  }
  assert.equal(day,14)
  assert.ok(service(12.8,true).x>360)
})
test('the upper platform is dark before the pilot headline replaces it',()=>{
  assert.equal(upper(3.05),1)
  assert.equal(upper(6.4),0)
  for(let t=3;t<7;t+=.05)assert.ok(upper(t+.05)<=upper(t))
})
test('the day board waits below the picture in every shape, and only narrow phones need more room',()=>{
  for(const [w,h] of [[1920,1080],[1376,970],[970,1322],[1080,1920],[390,844],[375,812],[430,932],[360,800]]){
    const {y,k}=focus(w,h),gap=below({h,y,k})
    for(let t=0;t<5.6;t+=.05)assert.ok(gap-320>(h-y)/k/zoom(t),w+'x'+h+' at '+t.toFixed(2))
    if(w/h>.55)assert.equal(gap,847)
  }
})
