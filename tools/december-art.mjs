// Repack the six approved background paintings. This never calls a model.
import {readFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import brief from '../art/december/paintings.json' with {type:'json'}

await mkdir('public/december',{recursive:true})
for(const {id,sha256} of brief.masters){
  const file=await readFile('working/december/art/'+id+'.webp')
  if(createHash('sha256').update(file).digest('hex')!==sha256)throw Error('Check December source '+id)
  const image=sharp(file).resize({width:2048,withoutEnlargement:true})
  const dest='public/december/'+id
  const out=await image.clone().webp({quality:91,effort:5}).toFile(dest+'.webp')
  const mobile=await image.clone().avif({quality:75,effort:5,chromaSubsampling:'4:4:4'}).toFile(dest+'.avif')
  console.log(id,out.width,out.height,out.size,mobile.size)
}
