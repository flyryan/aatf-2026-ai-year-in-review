// Cut the approved paintings to what the scene needs. Never calls a model.
//   node art/december/locks/pack.mjs
// The masters are in working/polish-4/candidates/locks/masters, their receipts
// here in paintings.json. REVIEW_MASTERS names another folder.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
const from=process.env.REVIEW_MASTERS??'working/december-last/locks/masters/',to='public/december/locks/'
await mkdir(to,{recursive:true})
const used=['lower-2','upper','front','close','old','roof','tunnel-2']
const {briefs}=JSON.parse(await readFile('art/december/locks/briefs.json','utf8'))
const masters=await Promise.all(used.map(async name=>{
  const file=await readFile(from+name+'.png'),receipt=JSON.parse(await readFile(from+name+'.json','utf8'))
  if(createHash('sha256').update(file).digest('hex')!==receipt.sha256)throw Error('Check '+name)
  return {id:name,sha256:receipt.sha256,cost:receipt.cost,prompt:briefs[name.replace(/-\d$/,'')].prompt}
}))
await writeFile('art/december/locks/paintings.json',JSON.stringify({provider:'OpenRouter',model:'google/gemini-nano-banana-3',use_case:'film_story',masters},null,2)+'\n')
let total=0
async function save(name,image){
  const png=await image.png().toBuffer()
  const a=await sharp(png).webp({quality:88,alphaQuality:92,effort:6}).toFile(to+name+'.webp')
  const b=await sharp(png).avif({quality:68,effort:6,chromaSubsampling:'4:4:4'}).toFile(to+name+'.avif')
  total+=a.size;console.log(name,a.width+'x'+a.height,a.size,b.size)
}
// Eleven cells of 232 by 500: five lower pins, five upper ones, the spring. Each stands
// on the lower edge in the middle and is 200 wide.
const cell={w:232,h:500}
const cuts=[...[[169,687],[671,406],[1173,585],[1673,318],[2176,495]].map(([l,t])=>['lower-2',l,t,376,1228-t]),
  ...[176,591,1004,1414,1829].map(l=>['upper',l,660,300,633]),['upper',2242,239,304,1054,480]]
const cells=await Promise.all(cuts.map(async([file,left,top,width,height,tall],i)=>{
  const h=tall??Math.round(height*200/width)
  const input=await sharp(from+file+'.png').extract({left:left-2,top,width:width+4,height}).resize(202,h,{fit:'fill'}).png().toBuffer()
  return {input,left:i*cell.w+15,top:cell.h-h}
}))
await save('lock-pins',sharp({create:{width:cuts.length*cell.w,height:cell.h,channels:4,background:'#0000'}}).composite(cells))
// Everything outside is already painted as it looks at night, so that the film needs no copy of it.
const night=[143,160,214].map(v=>v/255)
const dusk=image=>image.linear(night,[0,0,0])
// The house is a little lighter at its sides: where two windows meet, that would show as a stripe.
const seams=Buffer.from(`<svg width="1168" height="1557"><defs><linearGradient id="a"><stop offset="0" stop-color="#0c1536" stop-opacity=".25"/><stop offset=".5" stop-color="#0c1536" stop-opacity=".11"/><stop offset="1" stop-color="#0c1536" stop-opacity="0"/></linearGradient></defs>
<rect width="46" height="1557" fill="url(#a)"/><rect width="46" height="1557" fill="url(#a)" transform="translate(1168 0) scale(-1 1)"/></svg>`)
const front=await dusk(sharp(from+'front.png').resize(1168).removeAlpha()).png().toBuffer()
await save('lock-front',sharp(front).composite([{input:seams}]))
// The door from close by lies on that front, which is soft at this size. It has soft edges, so that no line shows between them.
const close=await dusk(sharp(from+'close.png').resize(1920).removeAlpha()).png().toBuffer(),{width:cw,height:ch}=await sharp(close).metadata()
const fade=(id,to,size)=>`<linearGradient id="${id}" ${to}>${[0,.15,.3,.5,.7,.85,1].map(u=>[u*size,u*u*(3-2*u)]).flatMap(([at,v])=>[[at,v],[1-at,v]]).sort((a,b)=>a[0]-b[0]).map(([at,v])=>`<stop offset="${at}" stop-color="#fff" stop-opacity="${v}"/>`).join('')}</linearGradient>`
const soft=(id,to,size)=>({input:Buffer.from(`<svg width="${cw}" height="${ch}"><defs>${fade(id,to,size)}</defs><rect width="${cw}" height="${ch}" fill="url(#${id})"/></svg>`),blend:'dest-in'})
await save('lock-close',sharp(close).ensureAlpha().composite([soft('a','x2="1" y2="0"',.09),soft('b','x2="0" y2="1"',.15)]))
// The disc itself, without the faint veil the model left around it.
const old=await sharp(from+'old.png').extract({left:101,top:102,width:1845,height:1845}).png().toBuffer()
await save('lock-old',sharp(old).resize(840,840,{fit:'fill'}))
const roof=await sharp(from+'roof.png').extract({left:38,top:132,width:2989,height:1128}).png().toBuffer()
await save('lock-roof',sharp(roof).resize(1040).linear([...night,1],[0,0,0,0]))
await save('lock-barrel',sharp(from+'tunnel-2.png').resize(1440))
// The bars of the balcony in front of the door, keyed out of the same painting:
// what falls behind them is seen between them.
const box={left:466,top:1630,width:820,height:470}
const {data,info}=await sharp(from+'front.png').extract(box).ensureAlpha().raw().toBuffer({resolveWithObject:true})
for(let i=0;i<data.length;i+=4){
  const [r,g,b]=[data[i],data[i+1],data[i+2]],l=.3*r+.59*g+.11*b
  const dark=1-Math.min(1,Math.max(0,(l-46)/22)),snow=Math.min(1,Math.max(0,(l-128)/30))
  data[i+3]=Math.round(255*Math.max(dark,snow))
}
await save('lock-rail',sharp(data,{raw:{width:info.width,height:info.height,channels:4}}).resize(547).linear([.58,.58,.58,1],[24,34,74,0].map(v=>v*.42)))
console.log((total/1048576).toFixed(2)+' MB as webp')
