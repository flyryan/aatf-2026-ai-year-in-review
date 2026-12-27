// Verify the OpenRouter receipts before packaging art. Only animation
// layers go into the player. Reference compositions stay in the art log.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {withLever} from './lamp.mjs'

const studies=['inbetweens']
const comps=['allegro','andante','vivace']
const {sets,cels}=JSON.parse(await readFile('art/september/layers.json','utf8'))
const prior=JSON.parse(await readFile('art/september/usage.json','utf8'))
const requested=process.argv.slice(2)
// Keep the receipt for the first glass study, which the DNA scene replaced.
const masters=prior.masters.filter(m=>['blown','flight','reservoir','dome','witness','emissary','stack','look-in','portrait','vires','drawers'].includes(m.name.substring(10)))
for(const path of ['art/september','public/september'])await mkdir(path,{recursive:true})
for(const slug of [...studies,...comps,...sets,...cels]){
  // What the Thames mirrors is made from the painting of the river: art/september/tide.mjs.
  if(slug==='tide')continue
  const id='september-'+slug,source='working/masters/'+id
  const {name,model,provider,width,height,alpha,sha256,usage}=JSON.parse(await readFile(source+'.json','utf8'))
  const bytes=await readFile(source+'.png')
  if(name!==id||provider!=='OpenRouter'||model!=='google/gemini-nano-banana-3'||
     createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Check the source of '+id)
  masters.push({name,model,provider,width,height,alpha,sha256,costUSD:usage.cost})
  if(studies.includes(slug))continue
  const spec=JSON.parse(await readFile('art/briefs/'+id+'.json','utf8'))
  if(requested.some(a=>!a.startsWith('--'))&&!requested.includes(slug))continue
  const proof=comps.includes(slug)
  if(cels.includes(slug)!==alpha)throw Error('Unexpected background on '+id)
  const dst=proof?'art/september/'+id+'.webp':'public/september/'+slug+'.webp'
  const painting=sharp(bytes).resize({width:proof?1000:spec.width,withoutEnlargement:true})
  const layer=proof?painting:await withLever(painting,id)
  // The web player can fetch one of two encodings. Make both from the
  // signed-off master, at matching dimensions. The offline film stays WebP.
  await layer.clone().webp({quality:alpha?94:89,alphaQuality:100,effort:5}).toFile(dst)
  if(!proof&&!process.argv.includes('--webp')){
    await layer.avif({quality:alpha?76:77,effort:5,chromaSubsampling:'4:4:4'})
      .toFile('public/september/'+slug+'.avif')
  }
}
const totalUSD=Number(masters.reduce((s,m)=>s+m.costUSD,0).toFixed(8))
await writeFile('art/september/usage.json',JSON.stringify({totalUSD,masters},null,2)+'\n')
console.log(masters.length,'verified masters. USD',totalUSD)
