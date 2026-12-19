// Verify the OpenRouter receipts before packaging art. Only animation
// layers go into the player. Reference compositions stay in the art log.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'

const comps=["orbit","time","meridian","sign","runner","threads","vision","advances","cutting","authorship","greeting","viaduct"]
const sets=["earth","calendar","ring","cloudport","skylight","arcade","track","chronograph","isolation","clinic","thames","causeway","editor","tray","interpreter"]
const cels=["cyclone","handset","lookout","meet","wave"]
const requested=process.argv.slice(2)
const masters=[]
for(const path of ['art/august','public/august'])await mkdir(path,{recursive:true})
for(const slug of [...comps,...sets,...cels]){
  const id='august-'+slug,source='working/masters/'+id
  const {name,model,provider,width,height,alpha,sha256,usage}=JSON.parse(await readFile(source+'.json','utf8'))
  const bytes=await readFile(source+'.png')
  if(name!==id||provider!=='OpenRouter'||model!=='google/gemini-nano-banana-3'||
     createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Check the source of '+id)
  masters.push({name,model,provider,width,height,alpha,sha256,costUSD:usage.cost})
  const spec=JSON.parse(await readFile('art/briefs/'+id+'.json','utf8'))
  if(requested.length&&!requested.includes(slug))continue
  const proof=comps.includes(slug)||slug==='meet'
  if(cels.includes(slug)!==alpha)throw Error('Unexpected background on '+id)
  const dst=(proof?'art/':'public/')+'august/'+slug+'.webp'
  const layer=sharp(bytes).resize({width:proof?1000:spec.width,withoutEnlargement:true})
  // The web player can fetch one of two encodings. Make both from the
  // signed-off master, at the same dimensions. The offline film stays WebP.
  await layer.clone().webp({quality:alpha?94:90,alphaQuality:100,effort:5}).toFile(dst)
  if(!proof&&slug!=='handset'){
    await layer.avif({quality:alpha?76:77,effort:5,chromaSubsampling:'4:4:4'})
      .toFile('public/august/'+slug+'.avif')
  }
}
const totalUSD=Number(masters.reduce((s,m)=>s+m.costUSD,0).toFixed(8))
await writeFile('art/august/usage.json',JSON.stringify({totalUSD,masters},null,2)+'\n')
console.log(masters.length,'verified masters. USD',totalUSD)
