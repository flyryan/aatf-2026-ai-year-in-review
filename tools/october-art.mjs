// Offline packaging only. Regenerating artwork is a separate, explicit
// job in tools/art.mjs. Never send artwork or credentials during a build.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'

const proofs=['overture','toccata']
const sets=['desk','stacks','vault','bell','exchange','farm','shelf']
const cels=['reader','listener','fox']
const masters=[]
for(const dir of ['public/october','art/october'])await mkdir(dir,{recursive:true})
for(const slug of [...proofs,...sets,...cels]){
  const id='october-'+slug,src='working/masters/'+id
  const {name,width,height,alpha,model,provider,sha256,usage}=JSON.parse(await readFile(src+'.json','utf8'))
  const spec=JSON.parse(await readFile('art/briefs/'+id+'.json','utf8'))
  const bytes=await readFile(src+'.png')
  if(name!==id||provider!=='OpenRouter'||model!=='google/gemini-nano-banana-3'||
    alpha!==cels.includes(slug)||alpha!==spec.transparent||
    createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Check the master and receipt for '+id)
  masters.push({name,model,provider,width,height,alpha,sha256,costUSD:usage.cost})
  if(process.argv.length>2&&!process.argv.slice(2).includes(slug))continue
  const proof=proofs.includes(slug),dst=(proof?'art':'public')+'/october/'+slug
  const layer=sharp(bytes).resize({width:proof?1000:spec.width,withoutEnlargement:true})
  await layer.clone().webp({quality:alpha?94:89,alphaQuality:100,effort:5}).toFile(dst+'.webp')
  if(!proof)await layer.avif({quality:alpha?76:77,effort:5,chromaSubsampling:'4:4:4'}).toFile(dst+'.avif')
}
const totalUSD=Number(masters.reduce((s,m)=>s+m.costUSD,0).toFixed(8))
await writeFile('art/october/usage.json',JSON.stringify({totalUSD,masters},null,2)+'\n')
console.log(masters.length,'verified library masters. USD',totalUSD)
