import test from 'node:test'
import assert from 'node:assert/strict'
import {marks,spread,trim,W,H} from '../src/december/layers.ts'
import {at} from '../src/december/timing.ts'

test('every edit happens while the layers are apart, and they close before the cut',()=>{
  assert.equal(spread(marks.select),0)
  for(const t of [marks.paint,marks.paint+1.02,marks.type,marks.type+.62,marks.clear,marks.clear+.62])
    assert.equal(spread(t),1,String(t))
  assert.equal(spread(marks.join+.72),0)
  assert.ok(marks.join+.72<at.planet-at.edit)
})
test('a sheet leaves the screen and returns to it only as high as the opening',()=>{
  // The screen is 648 by 406, and a sheet lies in it at .891 of its size.
  const high=t=>.891*(H-2*trim(spread(t)))
  assert.ok(Math.abs(.891*W-646)<.1)
  for(const t of [marks.lift,marks.join+.72])assert.ok(Math.abs(high(t)-406)<1e-6)
  // Below .02 the opening itself cuts the sheets off. There is nothing left to cut.
  for(let t=marks.lift;t<marks.join+.72;t+=1/240)if(spread(t)<.05)assert.ok(Math.abs(high(t)-406)<1e-6,String(t))
  assert.equal(trim(1),0)
  for(let t=marks.lift;t<marks.join+.7;t+=1/60)assert.ok(Math.abs(high(t+1/60)-high(t))<9,String(t))
})
