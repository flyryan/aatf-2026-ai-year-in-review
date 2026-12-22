// Prepare the six small positive prints that run through the gate.
// Never require the player to render a second 3D world inside one frame.
import {readFileSync,writeFileSync} from 'node:fs'
import {withCamera} from './camera.mjs'
import {prints,reserve} from '../../src/astra/exposures.ts'

// WebGL and the browser WebP encoder can round differently from one GPU
// to the next. Compare each decoded image so an obsolete frame cannot
// hide in the average of the entire strip.
async function compare(page,path,fresh,times,phone){
  const saved=readFileSync(path,'base64')
  const delta=await page.evaluate(async([a,b,phone])=>{
    const w=phone?54:96,h=phone?96:54
    const draw=async payload=>{
      const img=new Image()
      img.src='data:image/webp;base64,'+payload
      await img.decode()
      const sheet=document.createElement('canvas')
      const c=sheet.getContext('2d')
      sheet.width=w;sheet.height=h
      c.imageSmoothingQuality='high'
      const frames=[]
      const fw=img.width/3,fh=fw*h/w
      for(let y=0;y<img.height;y+=fh)for(let x=0;x<img.width;x+=fw){
        c.drawImage(img,x,y,fw,fh,0,0,w,h)
        frames.push(c.getImageData(0,0,w,h).data)
      }
      return frames
    }
    const left=await draw(a),right=await draw(b)
    return left.map((p,i)=>{
      const q=right[i]
      return Math.sqrt(p.reduce((sum,v,j)=>sum+(v-q[j])**2,0)/(w*h*3))
    })
  },[saved,fresh,phone])
  const bad=delta.findIndex(x=>x>3)
  if(delta.length!==times.length)throw new Error('Frame count changed in '+path)
  if(bad>=0)throw new Error('Refresh '+path+' at '+times[bad]+' s')
}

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
      if(process.argv.includes('--check'))await compare(page,path,atlas,times,phone)
      else writeFileSync(path,bytes)
      console.log(path,bytes.length)
    }
  })
}
// Reopen the camera with the new filmstrip. Two of the stills include it.
await expose('frames',prints,960,540,.82)
await expose('still',reserve,864,486,.765)
