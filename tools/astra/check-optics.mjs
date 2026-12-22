// Inspect the uncompressed image. Sampling the final MP4 would conceal
// single-sample defects, particularly where the trails skim the surface.
import assert from 'node:assert/strict'
import {withCamera} from './camera.mjs'

await withCamera(async(page,check)=>{
  for(const [w,h] of [[1220,686],[640,1138]]){
    const bad=await page.evaluate(async([w,h])=>{
      const film=document.getElementById('screen')
      const violations=[]
      for(const t of [33.12,33.51,33.73,34.2,34.44,34.68,34.7,34.91,35.09]){
        await window.capture(t,w,h)
        const y=Math.ceil(.57*h)
        const rgba=film.getContext('2d').getImageData(0,y,w,h-y).data
        for(let i=0;i<rgba.length;i+=4){
          if(rgba[i]+rgba[i+1]+rgba[i+2]===0){
            violations.push({t,x:(i/4)%w,y:y+Math.floor(i/(4*w))})
            break
          }
        }
      }
      return violations
    },[w,h])
    check()
    assert.deepEqual(bad,[],w+'×'+h+' black pixels on the water')
  }
  console.log('Water held colour through all five trails in both orientations')
})
