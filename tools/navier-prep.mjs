// node --experimental-strip-types tools/navier-prep.mjs
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {elevation,streamlines} from '../src/september/streamlines.ts'

import {ceiling,levels,floorHeight,bays,radius,libraryCamera} from '../src/september/camera.ts'

const root=fileURLToPath(new URL('../working/',import.meta.url))
const folder=resolve(root,'september/blender')
await Promise.all([folder,resolve(root,'qa/september')].map(p=>mkdir(p,{recursive:true})))
const streams=streamlines().map(({family,hue,points})=>({family,hue,points}))
await writeFile(resolve(folder,'streams.json'),JSON.stringify({elevation,streams}))
console.log('Wrote '+streams.length+' paths to '+folder)

const shots=Array.from({length:22*30+1},(_,i)=>libraryCamera(8+i/30))
const hall={shots,ceiling,levels,floorHeight,bays,radius}
await writeFile(resolve(folder,'camera.json'),JSON.stringify(hall))

import {ascent,post,settled,surfaceTime} from '../src/september/ascent.ts'
import {wall,slope,apex} from '../src/september/observatory.ts'

const w=1280,h=720,fps=30,first=30
const sweep=Array.from({length:111},(_,i)=>{
  const t=i/fps+first,{x,y,z,u,v,cy,sy,cp,sp,f}=ascent(w,h,t)
  return {t,eye:[x,y,z],forward:[cp*sy,sp,-cp*cy],up:[-sp*sy,cp,sp*cy],f,u,v}
})
const p=ascent(w,h,settled)
const rail=Array.from({length:28*12},(_,i)=>post(i*Math.PI/(14*12),p.q.railHeight/p.q.S))
const study={w,h,first,settled,fps,surfaceTime,paw:p.paw,wall,slope,apex,rail,sweep}
await writeFile(resolve(folder,'ascent.json'),JSON.stringify(study))
