// Verify the OpenRouter receipts before packaging art. Only animation
// layers go into the player. Reference compositions stay in the art log.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'

const comps=['skyline','crowd','observatory','archive','investigation','terminal','partners','letter','turbine','passage']
const sets=['waterfront','stadium','locker','strongroom','door-front','door-back','console','rotunda','rooftops','foundry','highlands']
const cels=['passenger','armillary','marquee']
const requested=process.argv.slice(2)
const masters=[]
for(const path of ['art/july','public/july'])await mkdir(path,{recursive:true})
for(const slug of [...comps,...sets,...cels]){
  const id='july-'+slug,source='working/masters/'+id
  const {name,model,provider,width,height,alpha,sha256,usage}=JSON.parse(await readFile(source+'.json','utf8'))
  const bytes=await readFile(source+'.png')
  if(name!==id||provider!=='OpenRouter'||model!=='google/gemini-nano-banana-3'||
     createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Check the source of '+id)
  masters.push({name,model,provider,width,height,alpha,sha256,costUSD:usage.cost})
  if(requested.length&&!requested.includes(slug))continue
  const spec=JSON.parse(await readFile('art/briefs/'+id+'.json','utf8'))
  const proof=comps.includes(slug)
  if(cels.includes(slug)!==alpha)throw Error('Unexpected background on '+id)
  const dst=(proof?'art/':'public/')+'july/'+slug+'.webp'
  // The terminal sits in front of the archive. Retain the original
  // reflections on the glass and cut only around its outer casing.
  const layer=sharp(bytes).resize({width:proof?1000:spec.width,withoutEnlargement:true})
  if(slug==='console'){
    const edge='M517 429L534 400Q543 387 544 374L547 59Q549 39 566 39H951Q969 39 971 57L974 375Q975 388 984 400L1003 429Z'
    const mask=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${spec.width}" height="${Math.round(spec.width*height/width)}" viewBox="0 0 1000 ${1000*height/width}"><path d="${edge}" fill="white"/></svg>`)
    layer.composite([{input:mask,blend:'dest-in'}])
  }
  await layer.webp({quality:alpha?94:90,alphaQuality:100,effort:5}).toFile(dst)
}
const totalUSD=Number(masters.reduce((s,m)=>s+m.costUSD,0).toFixed(8))
await writeFile('art/july/usage.json',JSON.stringify({totalUSD,masters},null,2)+'\n')
console.log(masters.length,'verified masters. USD',totalUSD)
