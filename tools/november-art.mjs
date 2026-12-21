// Package the approved November cels locally. Only tools/art.mjs talks
// to the image service, one explicitly requested new painting at a time.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'

const layers={
  'evening-room':1920,gamer:900,links:2048,headland:1152,'mill-house':640,
  margherita:620,pizzeria:1024,plinth:1750,lab:2048,switchboard:1024
}
const destination='public/november/finale'
await mkdir(destination,{recursive:true})
const masters=[]
for(const [id,width] of Object.entries(layers)){
  const prefix='working/masters/november-'+id
  const bytes=await readFile(prefix+'.png')
  const {name,model,provider,sha256,alpha,usage}=JSON.parse(await readFile(prefix+'.json','utf8'))
  const spec=JSON.parse(await readFile('art/briefs/november-'+id+'.json','utf8'))
  if(name!=='november-'+id||model!=='google/gemini-nano-banana-3'||provider!=='OpenRouter'||
    spec.transparent!==alpha||sha256!==createHash('sha256').update(bytes).digest('hex'))throw Error('Check '+id)
  const dest=destination+'/'+id
  const layer=sharp(bytes).resize({width,withoutEnlargement:true})
  const meta=await layer.clone().webp({quality:alpha?94:89,alphaQuality:100,effort:5}).toFile(dest+'.webp')
  await layer.clone().avif({quality:alpha?77:75,effort:5,chromaSubsampling:'4:4:4'}).toFile(dest+'.avif')
  masters.push({name,model,provider,sha256,width:meta.width,height:meta.height,alpha,costUSD:usage.cost})
}
const totalUSD=Number(masters.reduce((sum,row)=>sum+row.costUSD,0).toFixed(8))
await writeFile('art/november/flight-art.json',JSON.stringify({totalUSD,masters},null,2)+'\n')
console.log(masters.length,'verified cels. USD',totalUSD)
