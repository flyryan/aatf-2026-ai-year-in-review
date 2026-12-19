import test from 'node:test'
import assert from 'node:assert/strict'
import {riverRow,riverRun,riverScale,horizon,quay,pier} from '../src/september/thames.ts'

test('the river meets the quay and the pier at their projected depth on every frame',()=>{
  for(let frame=170;frame<632;frame++){
    const run=riverRun(frame/60)
    for(const row of [quay,pier]){
      if(row===pier&&run>=.787)continue
      const k=riverScale(row,run)
      const projected=horizon+(row-horizon)*k
      assert.ok(k>0)
      assert.ok(Math.abs(riverRow(projected,run)-row)<1e-7)
    }
    if(run<.787){
      const next=riverRun((frame+1)/60)
      const shore=riverScale(quay,next)-riverScale(quay,run)
      const near=riverScale(pier,next)-riverScale(pier,run)
      assert.ok(near>shore&&shore>0)
    }
  }
})
