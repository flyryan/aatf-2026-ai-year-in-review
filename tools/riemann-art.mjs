// Authoring only. Verify every paid master against its own receipt.
// A normal build uses only the approved local encodes, never the API.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import layers from '../art/riemann/layers.json' with {type:'json'}

const {proofs,backgrounds,overlays}=layers
const masters=[]
for(const dir of ['public/riemann','art/riemann'])await mkdir(dir,{recursive:true})
const files=process.argv.slice(2)
for(const slug of [...proofs,...backgrounds,...overlays]){
  const id='riemann-'+slug,base='working/masters/'+id
  const {name,model,provider,width,height,alpha,sha256,usage}=JSON.parse(await readFile(base+'.json','utf8'))
  const spec=JSON.parse(await readFile('art/briefs/'+id+'.json','utf8'))
  const bytes=await readFile(base+'.png')
  if(name!==id||provider!=='OpenRouter'||model!=='google/gemini-nano-banana-3'||
    (!proofs.includes(slug)&&alpha!==overlays.includes(slug))||alpha!==spec.transparent||
    createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Check '+id)
  masters.push({name,model,provider,width,height,alpha,sha256,costUSD:usage.cost})
  if(files.length&&!files.includes(slug))continue
  const proof=proofs.includes(slug),target=(proof?'art/':'public/')+'riemann/'+slug
  const plate=sharp(bytes).resize({width:proof?1000:spec.width,withoutEnlargement:true})
  await plate.webp({quality:alpha?92:slug==='oak'?83:88,alphaQuality:100,effort:5}).toFile(target+'.webp')
}
const totalUSD=Number(masters.reduce((s,m)=>s+m.costUSD,0).toFixed(8))
await writeFile('art/riemann/usage.json',JSON.stringify({totalUSD,masters},null,2)+'\n')
console.log('Riemann •',masters.length,'verified masters • USD',totalUSD)
