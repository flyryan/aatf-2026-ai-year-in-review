// Verify the OpenRouter receipts before packaging art. Only animation
// layers go into the player. Reference compositions stay in the art log.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'

const comps=['skyline','crowd','observatory','archive','locker','investigation','terminal','partners','letter','turbine','passage']
const sets=['waterfront','stadium','console','rotunda','rooftops','foundry','highlands']
const cels=['passenger','armillary','marquee']
const masters=[]
for(const path of ['art/july','public/july'])await mkdir(path,{recursive:true})
for(const slug of [...comps,...sets,...cels]){
  const id='july-'+slug,source='working/masters/'+id
  const {name,model,provider,width,height,alpha,sha256,usage}=JSON.parse(await readFile(source+'.json','utf8'))
  const bytes=await readFile(source+'.png')
  if(name!==id||provider!=='OpenRouter'||model!=='google/gemini-nano-banana-3'||
     createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Check the source of '+id)
  masters.push({name,model,provider,width,height,alpha,sha256,costUSD:usage.cost})
  const spec=JSON.parse(await readFile('art/briefs/'+id+'.json','utf8'))
  const proof=comps.includes(slug)
  if(cels.includes(slug)!==alpha)throw Error('Unexpected background on '+id)
  const dst=(proof?'art/':'public/')+'july/'+slug+'.webp'
  await sharp(bytes).resize({width:proof?1000:spec.width,withoutEnlargement:true})
    .webp({quality:alpha?94:90,alphaQuality:100,effort:5}).toFile(dst)
}
const totalUSD=Number(masters.reduce((s,m)=>s+m.costUSD,0).toFixed(8))
await writeFile('art/july/usage.json',JSON.stringify({totalUSD,masters},null,2)+'\n')
console.log(masters.length,'verified masters. USD',totalUSD)
