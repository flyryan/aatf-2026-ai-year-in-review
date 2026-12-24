// The December covers one can stand in front of, larger than the others. The
// edition of a day comes out on the next one: its cover lies under that date.
//   node art/ending/year/near.mjs <folder with <date>/hero.webp>
import sharp from 'sharp'
import {mkdirSync} from 'node:fs'
const from=process.argv[2],root=new URL('../../../',import.meta.url).pathname,out=root+'public/ending/year/'
const near=['12-16','12-07','12-10','12-12','12-08','12-14']
mkdirSync(out,{recursive:true})
let total=0
for(const [i,d] of near.entries()){
  const next=new Date(Date.parse('2026-'+d)+864e5).toISOString().slice(0,10)
  const {size}=await sharp(from+'/'+next+'/hero.webp').resize(896,392,{fit:'cover',kernel:'lanczos3'}).avif({quality:58,effort:6}).toFile(out+'near'+i+'.avif')
  total+=size
}
console.log(near.length,'covers,',(total/1024).toFixed(0),'KB')
