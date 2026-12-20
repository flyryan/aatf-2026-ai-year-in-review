import {test} from 'node:test'
import assert from 'node:assert/strict'
import {column,till} from '../src/october/filing.ts'

test('the brass columns use six-month revenue in millions from the filing, before rounding the labels',()=>{
  const a=column(0,152),b=column(1,152)
  assert.equal(a.amount,'$1.2B')
  assert.equal(b.amount,'$16.3B')
  assert.ok(Math.abs(b.h/a.h-16286/1163)<1e-8)
  for(const [i,begin,end] of [[0,148,149],[1,149.5,151.8]]){
    const final=column(i,end)
    assert.equal(column(i,begin).h,0)
    assert.equal(final.rise,1)
    assert.equal(final.stop,end)
    for(let t=begin;t<end;t+=1/20){
      const state=column(i,t)
      assert.equal(state.x,final.x)
      assert.ok(state.h<column(i,t+.05).h)
    }
  }
  for(const [w,h] of [[320,780],[430,790],[1152,800],[1920,1080],[2200,900]]){
    const [x,y]=till(w,h,151.8)
    assert.ok(x>.42*w&&x<.82*w&&y>.3*h&&y<.8*h)
  }
})
