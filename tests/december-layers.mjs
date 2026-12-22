import test from 'node:test'
import assert from 'node:assert/strict'
import {marks,spread} from '../src/december/layers.ts'
import {at} from '../src/december/timing.ts'

test('every edit happens while the layers are apart, and they close before the cut',()=>{
  assert.equal(spread(marks.select),0)
  for(const t of [marks.paint,marks.paint+1.02,marks.type,marks.type+.62,marks.clear,marks.clear+.62])
    assert.equal(spread(t),1,String(t))
  assert.equal(spread(marks.join+.72),0)
  assert.ok(marks.join+.72<at.planet-at.edit)
})
