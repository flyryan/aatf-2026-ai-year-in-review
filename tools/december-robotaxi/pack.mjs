// Pack the three cels that cut.py makes from the approved masters. Never calls a model.
// uv run tools/december-robotaxi/cut.py && node tools/december-robotaxi/pack.mjs [folder]
import sharp from 'sharp'
const dir='working/december/robotaxi/',out=process.argv[2]??'public/december'
for(const [src,name,width,q,aq] of [['car','robotaxi',2048,88,62],['nose','robotaxi-nose',1760,86,60],['wheel','robotaxi-wheel',896,88,62]]){
  const im=sharp(dir+src+'.png').resize({width,kernel:'lanczos3'}),dst=out+'/'+name
  const a=await im.clone().webp({quality:q,alphaQuality:95,effort:6}).toFile(dst+'.webp')
  const b=await im.clone().avif({quality:aq,effort:6,chromaSubsampling:'4:4:4'}).toFile(dst+'.avif')
  console.log(name,a.width+'x'+a.height,'webp',a.size,'avif',b.size)
}
