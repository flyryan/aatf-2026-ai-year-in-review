// Package the reviewed OpenRouter masters. No model or external asset
// requests run when someone opens the film.
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {withLever} from './lamp.mjs'

const mockups=['switchyard','fleet','globe','jalapeno','signals','departure','platform','signal','hours','lab','line','silicon']
const retired=['stitch','sewing','gap']
const sets=['concourse','river','workroom','floor','bench','listening']
const parts=['canopy','engine','coach','watch','cylinders','machine','chip','panel','sensor']
const masters=[]
for(const path of ['art/june','public/june'])await mkdir(path,{recursive:true})
for(const slug of [...mockups,...sets,...parts,...retired]){
  const id='june-'+slug,path='working/masters/'+id
  const {name,model,provider,width,height,alpha,sha256,usage}=JSON.parse(await readFile(path+'.json','utf8'))
  const bytes=await readFile(path+'.png')
  if(name!==id||provider!=='OpenRouter'||model!=='google/gemini-nano-banana-3'||
     createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Check the source of '+id)
  masters.push({name,model,provider,width,height,alpha,sha256,costUSD:usage.cost})
  if(retired.includes(slug))continue
  if(mockups.includes(slug)){
    await copyFile('working/art-review/'+id+'.webp','art/june/'+slug+'.webp')
    continue
  }
  const spec=JSON.parse(await readFile('art/briefs/'+id+'.json','utf8'))
  if(parts.includes(slug)&&!alpha)throw Error('Expected transparent background for '+slug)
  // Match the calibrated coordinate system of the May workstation.
  const pipeline=slug==='listening'?sharp(bytes).resize(spec.width,2600,{fit:'fill'}):
    sharp(bytes).resize({width:spec.width,withoutEnlargement:true})
  await (await withLever(pipeline,id)).webp({quality:slug==='listening'?94:parts.includes(slug)?93:90,alphaQuality:100,effort:5})
    .toFile('public/june/'+slug+'.webp')
}
const totalUSD=Number(masters.reduce((s,m)=>s+m.costUSD,0).toFixed(8))
await writeFile('art/june/usage.json',JSON.stringify({totalUSD,masters},null,2)+'\n')
console.log(masters.length,'verified masters. USD',totalUSD)
