// Inspect the uncompressed image. Sampling the final MP4 would conceal
// single-sample defects, particularly where the trails skim the surface.
import assert from 'node:assert/strict'
import {withCamera} from './camera.mjs'
import {PerspectiveCamera} from 'three'
import {keys,place,point} from '../../src/astra/route.ts'
import {ball} from '../../src/astra/mallet.ts'
import {Swim} from '../../src/astra/swim.ts'
import {waterIndex} from '../../src/astra/subsurface.ts'
import {hits} from '../../src/astra/cues.ts'

// Solve the ray independently by bisection. At this angle the submerged
// throat appears much closer to the surface than straight projection.
function throat(lens,t,w,h){
  place(lens,t,w/h)
  const v=point(new Swim().pose(t).at([5.7725,-.63806,.84167]))
  const eye=lens.position
  const distance=Math.hypot(v.x-eye.x,v.z-eye.z)
  let a=0,b=distance
  for(let i=0;i<28;i++){
    const air=(a+b)*.5,water=distance-air
    if(air/Math.hypot(air,eye.y)<waterIndex*water/Math.hypot(water,v.y))a=air
    else b=air
  }
  const q=eye.clone().lerp(v,a/distance).setY(0).project(lens)
  return {t,x:Math.round((q.x+1)*w/2),y:Math.round((1-q.y)*h/2)}
}

await withCamera(async(page,check)=>{
  for(const [w,h] of [[1220,686],[640,1138]]){
    // Meter the projected face of the golden note directly at impact.
    // A large white patch here makes it impossible to see what struck
    // the key, especially during the fast run of eighth notes.
    const lens=new PerspectiveCamera(55,w/h,.65,900)
    const impacts=keys.flatMap(key=>[key.t,key.t+1/60].map(t=>{
      place(lens,t,w/h)
      const p=point(ball(t)),q=p.clone().project(lens)
      const r=.5*h*.197*lens.projectionMatrix.elements[5]/-p.applyMatrix4(lens.matrixWorldInverse).z
      return {t,x:w*(q.x+1)/2,y:h*(1-q.y)/2,r}
    }))
    const levels=await page.evaluate(async({w,h,impacts})=>{
      const film=document.getElementById('screen')
      const results=[]
      for(const {t,x,y,r} of impacts){
        await window.capture(t,w,h)
        const k=Math.ceil(r),size=2*k+1
        const data=film.getContext('2d').getImageData(Math.floor(x)-k,Math.floor(y)-k,size,size).data
        let n=0,warm=0,light=0
        for(let j=0;j<size;j++)for(let i=0;i<size;i++){
          if(Math.hypot(i-k,j-k)>.85*r)continue
          const a=(j*size+i)*4
          n++;warm+=data[a]-data[a+2];light+=data[a]
        }
        results.push({t,warm:warm/n,light:light/n})
      }
      return results
    },{w,h,impacts})
    check()
    for(const {t,light,warm} of levels){
      assert(light>225&&warm>32,`${w}×${h} mallet lost at ${t}s (red ${light}, red minus blue ${warm})`)
    }
    const glows=await page.evaluate(async({w,h,images})=>{
      const film=document.getElementById('screen')
      const light=[]
      for(const {t,x,y} of images){
        await window.capture(t,w,h)
        const d=film.getContext('2d').getImageData(x-9,y-6,19,13).data
        let teal=0
        for(let i=0;i<d.length;i+=4)teal+=d[i+1]-d[i]
        light.push(teal*4/d.length)
      }
      return light
    },{w,h,images:[-.354,-.223,-.111,0].map(dt=>throat(lens,hits.breach[0]+dt,w,h))})
    check()
    assert(glows.every(v=>v>34)&&Math.max(...glows)>70,
      `${w}×${h} no light near refracted throat (${glows.join(', ')})`)
    const bad=await page.evaluate(async([w,h])=>{
      const film=document.getElementById('screen')
      const violations=[]
      for(const t of [28.5,29.5,29.69,30,30.5,31,32.51,33.12,33.51,33.73,34.2,34.44,34.68,34.7,34.91,35.09]){
        await window.capture(t,w,h)
        const y=t<33?0:Math.ceil(.57*h)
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
    assert.deepEqual(bad,[],w+'×'+h+' black pixels around the station or trails')
  }
  console.log('Gold on all '+keys.length+' keys. Trim, reflections and the submerged whale passed in both orientations.')
},process.argv[2])
