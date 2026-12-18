// Package only the approved jobs. Never call a model during a build.
import sharp from 'sharp'
import {createHash} from 'node:crypto'
import {readFile,writeFile,copyFile,mkdir} from 'node:fs/promises'
const mockups=['night','tea','dispatch','harbor','pocket','arms-phone','handset']
const retired=['window','kitchen','room']
const backgrounds=[...retired.map(s=>'extended-'+s),'board']
const cutouts=['specs','cup','crt','cradle','arms-rest']
const masters=[]
for (const path of ['art/march','public/march'])await mkdir(path,{recursive:true})

import {matte} from './character-matte.mjs'
for(const slug of [...mockups,...retired,...backgrounds,...cutouts]){
  const stem='march-'+slug,file='working/masters/'+stem
  const meta=JSON.parse(await readFile(file+'.json','utf8'))
  const {name,model,provider,width,height,alpha,sha256,usage}=meta
  if(name!==stem||model!=='google/gemini-nano-banana-3'||provider!=='OpenRouter')throw Error(stem)
  const bytes=await readFile(file+'.png')
  if(sha256!==createHash('sha256').update(bytes).digest('hex'))throw Error('Master changed: '+stem)
  masters.push({name,model,provider,width,height,alpha,sha256,costUSD:usage.cost})
  if(retired.includes(slug))continue
  const dest=(mockups.includes(slug)?'art':'public')+'/march/'+slug.replace(/^extended-/,'')+'.webp'
  if(cutouts.includes(slug)){
    const spec=JSON.parse(await readFile('art/briefs/'+stem+'.json','utf8'))
    const {data,info}=await sharp(bytes).raw().toBuffer({resolveWithObject:true})
    if(info.channels!==4)throw Error('Expected transparency for '+stem)
    matte(data,width,height)
    await sharp(data,{raw:{width,height,channels:4}}).resize({width:spec.width,withoutEnlargement:true})
      .webp({quality:92,alphaQuality:100,effort:5}).toFile(dest)
  }else{
    await copyFile('working/art-review/'+stem+'.webp',dest)
  }
}
const totalUSD=Number(masters.reduce((sum,m)=>sum+m.costUSD,0).toFixed(8))
await writeFile('art/march/usage.json',JSON.stringify({totalUSD,masters},null,2)+'\n')
console.log(masters.length,'masters verified. USD',totalUSD)
