import {test} from 'node:test'
import assert from 'node:assert/strict'
import {column,cover,crown,fed,feeds,keystrokes,tape} from '../src/october/filing.ts'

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
})

test('the filing opens the shot and the taller column leads out of it, inside every frame',()=>{
  for(const [w,h] of [[320,780],[430,790],[1152,800],[1920,1080],[2200,900]]){
    for(const [t,mark,top] of [[146,cover,.3],[147,cover,.3],[151.8,cover,.3],[152.14,crown,.1],[153.2,crown,.1]]){
      const [x,y]=mark(w,h,t)
      assert.ok(x>.1*w&&x<.86*w&&y>top*h&&y<.88*h,`${w}x${h} at ${t}: ${x},${y}`)
    }
  }
})

test('someone keys in each figure before the crank raises its column',()=>{
  assert.equal(keystrokes.map(k=>k.digit).join(''),'116316286')
  const first=keystrokes.slice(0,4),second=keystrokes.slice(4)
  assert.ok(first.at(-1).at<148)
  assert.ok(second[0].at>149&&second.at(-1).at<149.5)
  // The same digit is always the same key, and no two digits share one.
  const caps=new Map()
  for(const {digit,x,y} of keystrokes){
    const spot=x+','+y
    assert.equal(caps.get(digit)??spot,spot)
    caps.set(digit,spot)
  }
  assert.equal(new Set(caps.values()).size,caps.size)
})

test('the tape prints the filing’s two figures and the growth between them',()=>{
  assert.deepEqual(tape.map(row=>row.text),['$1,163M','$16,286M','×14'])
  assert.ok(Math.abs(16286/1163-14)<.01)
  // Paper only ever comes out. Each line has cleared the slot when its
  // feed stops, and the line after it is still inside the machine.
  for(let t=146;t<154;t+=.02)assert.ok(fed(t+.02)>=fed(t))
  for(const [i,[,end]] of feeds.entries()){
    assert.ok(fed(end)>tape[i].from+.5*tape[i].size)
    if(tape[i+1])assert.ok(fed(end)<tape[i+1].from+.35*tape[i+1].size)
  }
  assert.ok(feeds[2][0]>=151.8,'the answer waits for the column')
})
