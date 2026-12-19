import test from 'node:test'
import assert from 'node:assert/strict'
import {consolePoint,shadow,throttle} from '../src/september/throttle.ts'

const near=(v,w)=>assert.ok(Math.abs(v-w)<1e-8,`${v} differs from ${w}`)
test('the train lever has a fixed underground pivot and stays seated in its slide',()=>{
  const samples=Array.from({length:121},(_,i)=>throttle(105+i/60))
  for(const {shaft,deck,length} of samples){
    const [x,y,z]=shaft(deck)
    near(x,0)
    near(z,0)
    assert.ok(Math.abs(y)<34)
    assert.deepEqual(shaft(0),[0,0,-80])
    const [,depth,height]=shaft(length)
    near(Math.hypot(depth,height+80),length)
    const [sx,sy,sz]=shadow(shaft(deck))
    near(sx,x)
    near(sy,y)
    near(sz,0)
  }
  function position(t){
    const {shaft,deck}=throttle(t)
    return shaft(deck)[1]
  }
  assert.ok(position(105.16)<-33)
  assert.ok(position(106.41)>33)
  assert.ok(position(106.50)<position(106.41))
  near(position(106.64),position(106.41))
})

test('both caps and the grip shadow converge with the transverse console trim during the pull',()=>{
  const slope=([x,y])=> (y-135)/(x-35)
  for(let i=0;i<=60;i++){
    const {shaft,length}=throttle(105.16+i*.025)
    const ends=[-42,42].map(x=>shaft(length,x))
    for(const [left,right] of [ends,ends.map(shadow)]){
      const far=consolePoint(left),nearCap=consolePoint(right)
      assert.ok(far[0]<nearCap[0])
      near(slope(far),slope(nearCap))
    }
    const grip=consolePoint(shaft(length)),cast=consolePoint(shadow(shaft(length)))
    assert.ok(cast[0]<grip[0]&&cast[1]>grip[1])
  }
})
