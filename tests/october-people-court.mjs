import test from 'node:test'
import assert from 'node:assert/strict'
import {flight} from '../src/october/people/court.ts'

test('The demonstration and Apollo release at the hand, fly a parabola and brake at the hole',()=>{
  for(const robot of [false,true]){
    const p=flight(0,robot)
    for(const t of [-.0001,.0001]){
      const [x,y]=flight(t,robot)
      assert.ok(Math.hypot(x-p[0],y-p[1])<.1)
    }
    let accel
    for(let i=1;i<72;i++){
      const [x0,y0]=flight((i-1)/60,robot),[x,y]=flight(i/60,robot),[x2,y2]=flight((i+1)/60,robot)
      accel??=y2-2*y+y0
      assert.ok(accel>0&&Math.abs(y2-2*y+y0-accel)<1e-7)
      assert.ok(x>x0&&Math.abs(x2-2*x+x0)<1e-7)
    }
    assert.deepEqual(flight(1.2,robot),[793,463])
    assert.deepEqual(flight(1.55,robot),[824,456])
    const [x,y]=flight(1.78,robot)
    assert.ok(x===824&&y>480)
  }
})
