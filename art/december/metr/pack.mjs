// Cut the approved paintings to what the scene needs. Never calls a model.
//   node art/december/metr/pack.mjs
// The masters are in working/december-last/metr/masters, their receipts here
// in paintings.json.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
const from='working/december-last/metr/masters/',to='public/december/metr/'
await mkdir(to,{recursive:true})
const used=['watchman','watchman-turn-2','desk','archway','paving','riser']
const {briefs}=JSON.parse(await readFile('art/december/metr/briefs.json','utf8'))
const masters=await Promise.all(used.map(async name=>{
  const file=await readFile(from+name+'.png'),receipt=JSON.parse(await readFile(from+name+'.json','utf8'))
  if(createHash('sha256').update(file).digest('hex')!==receipt.sha256)throw Error('Check '+name)
  return {id:name,sha256:receipt.sha256,cost:receipt.cost,prompt:briefs[name.replace(/-\d$/,'')].prompt}
}))
await writeFile('art/december/metr/paintings.json',JSON.stringify({provider:'OpenRouter',model:'google/gemini-nano-banana-3',use_case:'film_story',masters},null,2)+'\n')
async function save(name,image){
  const png=await image.png().toBuffer()
  const a=await sharp(png).webp({quality:88,alphaQuality:92,effort:6}).toFile(to+name+'.webp')
  const b=await sharp(png).avif({quality:68,effort:6,chromaSubsampling:'4:4:4'}).toFile(to+name+'.avif')
  console.log(name,a.width+'x'+a.height,a.size,b.size)
  return a.size
}
// The watchman in three cells: his coat and stool, his head from behind, and
// his head turned to the lamp. The cut runs along the edge of the collar.
const box={left:409,top:145,width:932,height:2114},cell={width:336,height:762}
const zoom=(x,y)=>[(620+x*.52-box.left).toFixed(1),(100+y*.52-box.top).toFixed(1)].join()
const collar=[[275,695],[400,649],[500,635],[600,649],[705,693]]
const edge=[[-900,1300],[-60,900],[120,847],[215,770],...collar,[770,770],[862,850],[1060,900],[1700,1300]]
const low=box.height+10
const coat='M'+edge.map(p=>zoom(...p)).join('L')+`L${box.width+10},${low}L-10,${low}Z`
const head=(...end)=>'M'+[[130,-90],[130,690],[262,712],...collar.map(([x,y])=>[x,y+12]),...end].map(p=>zoom(...p)).join('L')+'Z'
const shapes=[['watchman',coat],['watchman',head([862,700],[862,-90])],['watchman-turn-2',head([800,800],[840,800],[940,700],[940,-90])]]
const cells=await Promise.all(shapes.map(async([name,path],i)=>{
  const mask=Buffer.from(`<svg width="${box.width}" height="${box.height}"><path d="${path}" fill="#fff"/></svg>`)
  const cut=await sharp(from+name+'.png').extract(box).composite([{input:mask,blend:'dest-in'}]).png().toBuffer()
  return {input:await sharp(cut).resize(cell.width,cell.height,{fit:'fill'}).png().toBuffer(),left:i*(cell.width+4),top:0}
}))
let total=await save('watchman',sharp({create:{width:3*(cell.width+4),height:cell.height,channels:4,background:'#0000'}}).composite(cells))
total+=await save('guard-desk',sharp(from+'desk.png').extract({left:253,top:142,width:2214,height:1304}).resize(1060))
total+=await save('archway',sharp(from+'archway.png').extract({left:0,top:69,width:2720,height:1391}).resize(1560))
total+=await save('paving',sharp(from+'paving.png'))
total+=await save('riser',sharp(from+'riser.png').removeAlpha())
console.log((total/1048576).toFixed(2)+' MB as webp')
