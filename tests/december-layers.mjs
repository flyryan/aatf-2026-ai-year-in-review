import test from 'node:test'
import assert from 'node:assert/strict'
import {arm,desk,marks,off,spread,trim,W,H} from '../src/december/layers.ts'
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
test('his arms rest on the desk of the painting, and it begins where it does in the opening',()=>{
  const back=x=>desk[0]+x*desk[1]
  // The lower edge of the paw is on the wood, its upper one behind the edge of the desk.
  assert.ok(arm.wrist[1]+16.6>back(arm.wrist[0])+5&&arm.wrist[1]-16.6<back(arm.wrist[0]))
  // The studio of the opening: 1020 by 575 at (-10,-9.25).
  for(const x of [450,600,750,900])assert.ok(Math.abs(back(x)-(-9.25+.6451*575+(x+10)*.238*575/1020))<4,String(x))
})
test('nothing of him is cut off along a desk that is gone',()=>{
  assert.equal(off(marks.lift),0)
  // The desk goes with the background, and he stays whole when the sheets close.
  let last=0
  for(let t=marks.lift;t<at.planet-at.edit;t+=1/60){assert.ok(off(t)>=last,String(t));last=off(t)}
  for(let t=marks.lift+1.02;t<at.planet-at.edit;t+=1/60)assert.equal(off(t),1,String(t))
})
