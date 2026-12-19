import test from 'node:test'
import assert from 'node:assert/strict'
import {camera, district, framing, lights, progress} from '../src/overture/vortex-city.ts'

const city = district()
const first = Array.from({length:lights},(_,i)=>i).filter(i=>city.flight[i*4]<19)

test('five reflected windows register with five distinct addresses in the same district', () => {
  assert.equal(first.length,5)
  assert.equal(lights,10_000)
  assert.equal(city.home.length,4*lights)
  assert.equal(city.paths.length,3*lights)
  const addresses = new Set()
  for(let i=0;i<lights;i++) {
    const k=i*4
    addresses.add(city.home.slice(k,k+3).join('/'))
    assert.ok(city.flight[k]<city.flight[k+1])
  }
  assert.equal(addresses.size,lights)
  for(const aspect of [9/19.5,9/16,1,4/3,16/9,21/9]) {
    const cam=camera(21.48,aspect)
    for(const [order,i] of first.entries()) {
      const [px,py,pz]=city.home.slice(4*i,4*i+3)
      const depth=(pz-cam.z)*cam.ct-(py-cam.y)*cam.st
      const x=.5+(px-cam.x)*cam.lens/depth
      const y=.5-aspect*cam.lens*((py-cam.y)*cam.ct+(pz-cam.z)*cam.st)/depth
      assert.ok(Math.abs(x-(.5+(order-2)*18/150))<.0001)
      assert.ok(Math.abs(y-.51)<.0001)
    }
    const frame=framing(35.43,aspect)
    assert.ok(Math.abs(frame.x-.5)<.0001)
    assert.ok(Math.abs(frame.sx*aspect-frame.sy)<.0001)
  }
})

test('every pane advances along its path after the initial burst, including slow entrants', () => {
  // The flow curves turn out toward each tip. Progress must stay monotone.
  for(let i=0;i<lights;i++){
    let previous=0
    const end=39.47-city.flight[4*i+1]
    for(let frame=0;frame<=end*60;frame++) {
      const u=progress(city.paths,i,frame/60)
      if(!(u>=previous&&Number.isFinite(u)))assert.fail(`Pane ${i} reversed at ${frame/60}s into flight`)
      if(u>=1.06)break
      previous=u
    }
  }
})
