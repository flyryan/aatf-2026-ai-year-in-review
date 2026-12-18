// Package only the reviewed masters. The film never contacts a model.
import sharp from 'sharp'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import {matte} from './character-matte.mjs'
const studies=['paper','ledger','fold','colossus','winter','typing','keys','compass','hinge','return','funding','workflows']
const sets=['study','workbench','portrait-bench','memphis','hall','print','empty-keys','typing-room']
const parts=['grasp','board','cheek']
// Retain the original receipts without shipping superseded artwork.
const retired=['account','nib','viewer','joy','monitor','smile']
const masters=[]
for(const path of ['art/may','public/may'])await mkdir(path,{recursive:true})
for(const slug of [...studies,...sets,...parts,...retired]){
  const id='may-'+slug,file='working/masters/'+id
  const {name,model,provider,width,height,alpha,sha256,usage}=JSON.parse(await readFile(file+'.json','utf8'))
  const bytes=await readFile(file+'.png')
  if(name!==id||provider!=='OpenRouter'||model!=='google/gemini-nano-banana-3'||
     createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Unrecognized master '+id)
  masters.push({name,model,provider,width,height,alpha,sha256,costUSD:usage.cost})
  if(retired.includes(slug))continue
  const mock=studies.includes(slug),path=(mock?'art':'public')+'/may/'+slug+'.webp'
  if(mock){
    await copyFile('working/art-review/'+id+'.webp',path)
    continue
  }
  const spec=JSON.parse(await readFile('art/briefs/'+id+'.json','utf8'))
  let pipeline=sharp(bytes)
  if(parts.includes(slug)){
    if(!alpha)throw Error('Expected a transparent cel for '+id)
    const {data,info}=await pipeline.raw().toBuffer({resolveWithObject:true})
    if(info.channels!==4)throw Error('Check alpha on '+id)
    matte(data,width,height)
    pipeline=sharp(data,{raw:{width,height,channels:4}})
  }
  // Keep the original 16:9 frame intact. The square drawing supplies
  // the ceiling and lower desk outside the original field of view.
  if(slug==='typing-room'){
    const frame=await sharp('working/masters/may-typing.png').resize(2048).png().toBuffer()
    pipeline=pipeline.resize(2048,2036,{fit:'fill'}).composite([{input:frame,left:0,top:528}])
  }else pipeline=pipeline.resize({width:spec.width,withoutEnlargement:true})
  const quality=slug==='typing-room'||slug==='empty-keys'?94:parts.includes(slug)?92:89
  await pipeline.webp({quality,alphaQuality:100,effort:5}).toFile(path)
}
const totalUSD=Number(masters.reduce((s,m)=>s+m.costUSD,0).toFixed(8))
await writeFile('art/may/usage.json',JSON.stringify({totalUSD,masters},null,2)+'\n')
console.log(masters.length,'verified sources. USD',totalUSD)
