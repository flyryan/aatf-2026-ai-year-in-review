// Package only the approved jobs. Never call a model during a build.
import sharp from 'sharp'
import {createHash} from 'node:crypto'
import {readFile,writeFile,copyFile,mkdir} from 'node:fs/promises'
const mockups=['factors','flock','press','press-left','glasswing','rally','journal']
const backgrounds=['stock','walnut','sky','office','hall','arena','nocturne']
const cutouts=['printer','writing','bat','catch','specimen']
// Both press compositions and both grip studies are superseded by the
// articulated left paw in stamp.ts, the quill and its longer sheet by writing.
// Only their receipts belong in this pack.
const studies=['stamp','grip','quill','quill-long']
// Skunky writes with his left paw. The master shows the right one: the grip
// has neither tail nor knot in it, so it ships as its mirror image.
const mirrored=new Set(['writing'])
const retired=new Set(['press','press-left',...studies])
const masters=[]
for (const path of ['art/april','public/april'])await mkdir(path,{recursive:true})

import {matte} from './character-matte.mjs'
for(const slug of [...mockups,...backgrounds,...cutouts,...studies]){
  const stem='april-'+slug,file='working/masters/'+stem
  const meta=JSON.parse(await readFile(file+'.json','utf8'))
  const {name,model,provider,width,height,alpha,sha256,usage}=meta
  if(name!==stem||model!=='google/gemini-nano-banana-3'||provider!=='OpenRouter')throw Error(stem)
  const bytes=await readFile(file+'.png')
  if(sha256!==createHash('sha256').update(bytes).digest('hex'))throw Error('Master changed: '+stem)
  masters.push({name,model,provider,width,height,alpha,sha256,costUSD:usage.cost})
  if(retired.has(slug))continue
  const dest=(mockups.includes(slug)||slug==='catch'?'art':'public')+'/april/'+slug+'.webp'
  if(cutouts.includes(slug)){
    const spec=JSON.parse(await readFile('art/briefs/'+stem+'.json','utf8'))
    const {data,info}=await sharp(bytes).raw().toBuffer({resolveWithObject:true})
    if(info.channels!==4)throw Error('Expected transparency for '+stem)
    matte(data,width,height)
    await sharp(data,{raw:{width,height,channels:4}}).flop(mirrored.has(slug)).resize({width:spec.width,withoutEnlargement:true})
      // The arm lies large on white paper, where its dark shading must not break up.
      .webp({quality:slug==='writing'?96:92,smartSubsample:slug==='writing',alphaQuality:100,effort:5}).toFile(dest)
  }else{
    await copyFile('working/art-review/'+stem+'.webp',dest)
  }
}
const totalUSD=Number(masters.reduce((sum,m)=>sum+m.costUSD,0).toFixed(8))
await writeFile('art/april/usage.json',JSON.stringify({totalUSD,masters},null,2)+'\n')
console.log(masters.length,'masters verified. USD',totalUSD)
