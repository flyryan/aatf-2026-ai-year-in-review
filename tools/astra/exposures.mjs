// Prepare the six small positive prints that run through the gate.
// Never require the player to render a second 3D world inside one frame.
import {writeFileSync} from 'node:fs'
import {withCamera} from './camera.mjs'
import {prints,reserve} from '../../src/astra/exposures.ts'

async function expose(reel,times,width,height,quality){
  await withCamera(async(page,check)=>{
    for(const phone of [false,true]){
      const atlas=await page.evaluate(async([times,w,h,quality])=>{
        const strip=document.createElement('canvas')
        strip.width=3*w
        strip.height=times.length/3*h
        const c=strip.getContext('2d',{alpha:false})
        for(const [i,t] of times.entries()){
          await window.capture(t,w,h)
          c.drawImage(document.querySelector('#screen'),(i%3)*w,Math.floor(i/3)*h)
        }
        return strip.toDataURL('image/webp',quality).split(',')[1]
      },[times,...(phone?[height,width]:[width,height]),quality])
      check()
      const path='public/astra/'+reel+(phone?'-phone':'')+'.webp'
      const bytes=Buffer.from(atlas,'base64')
      if(bytes.toString('ascii',8,12)!=='WEBP')throw new Error('Could not encode exposures')
      writeFileSync(path,bytes)
      console.log(path,bytes.length)
    }
  })
}
// Reopen the camera with the new filmstrip. Two of the stills include it.
await expose('frames',prints,960,540,.82)
await expose('still',reserve,864,486,.765)
