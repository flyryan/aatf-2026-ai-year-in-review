// Local packaging of the approved masters, separately from commissioning
// paintings. No credentials, network access or generation in a build.
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import sharp from 'sharp'

const root='art/november/workshop'
const destination='public/november/workshop'
const names=['winter-bench','relay-bench','diode-mat','paris-call','test-cell','auto-line','drafting-table','airspace']
const masters=[]
await mkdir(destination,{recursive:true})
for(const name of names){
  const path='working/november/workshop/masters/'+name
  const spec=JSON.parse(await readFile(root+'/'+name+'.json','utf8'))
  const receipt=JSON.parse(await readFile(path+'.json','utf8'))
  const bytes=await readFile(path+'.png')
  const {model,provider,width,height,alpha,sha256,usage}=receipt
  if(name!==receipt.name||model!=='google/gemini-nano-banana-3'||provider!=='OpenRouter'
    ||alpha!==spec.transparent||createHash('sha256').update(bytes).digest('hex')!==sha256)
    throw Error('Check original image and receipt for '+name)
  masters.push({name,model,provider,width,height,alpha,sha256,costUSD:usage.cost})
  if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue
  const target=destination+'/'+name
  const layer=sharp(bytes).resize({width:spec.width,withoutEnlargement:true})
  await layer.clone().webp({quality:89,alphaQuality:100,effort:5}).toFile(target+'.webp')
  await layer.avif({quality:76,effort:5,chromaSubsampling:'4:4:4'}).toFile(target+'.avif')
}
const totalUSD=Number(masters.reduce((s,m)=>s+m.costUSD,0).toFixed(8))
await writeFile(root+'/usage.json',JSON.stringify({masters,totalUSD},null,2)+'\n')
console.log(masters.length,'verified workshop paintings. USD',totalUSD)
