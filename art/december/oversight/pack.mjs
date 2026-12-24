// Cut the approved paintings to what the scene needs. Never calls a model.
//   node art/december/oversight/pack.mjs
// The masters are in working/polish-2/oversight/masters, their receipts here in
// paintings.json. src/december/oversight.ts knows the cells and joints below.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
const from='working/polish-2/oversight/masters/',to='public/december/oversight/'
await mkdir(to,{recursive:true})
// The last researcher grew out of the two before her, so all three are listed.
const used=['night-desk','wastebasket','researcher-2','researcher-writes-2','researcher-whole']
const {briefs}=JSON.parse(await readFile('art/december/oversight/briefs.json','utf8'))
const masters=await Promise.all(used.map(async name=>{
  const file=await readFile(from+name+'.png'),receipt=JSON.parse(await readFile(from+name+'.json','utf8'))
  if(createHash('sha256').update(file).digest('hex')!==receipt.sha256)throw Error('Check '+name)
  return {id:name,sha256:receipt.sha256,cost:receipt.cost,prompt:briefs[name.replace(/-\d$/,'')].prompt}
}))
await writeFile('art/december/oversight/paintings.json',JSON.stringify({provider:'OpenRouter',model:'google/gemini-nano-banana-3',use_case:'film_story',masters},null,2)+'\n')
async function save(name,image){
  const png=await image.png().toBuffer()
  const a=await sharp(png).webp({quality:88,alphaQuality:92,effort:6}).toFile(to+name+'.webp')
  const b=await sharp(png).avif({quality:68,effort:6,chromaSubsampling:'4:4:4'}).toFile(to+name+'.avif')
  console.log(name,a.width+'x'+a.height,a.size,b.size)
  return a.size
}
// The board under the edge of the desk is painted too high, here it is half as high.
const rows=(top,height)=>sharp(from+'night-desk.png').removeAlpha().extract({left:0,top,width:2496,height}).png().toBuffer()
let total=await save('night-desk',sharp({create:{width:2496,height:1621,channels:3,background:'#000'}}).composite([
  {input:await rows(0,1104),left:0,top:0},
  {input:await sharp(await rows(1104,87)).resize(2496,44,{fit:'fill'}).png().toBuffer(),left:0,top:1104},
  {input:await rows(1191,473),left:0,top:1148}]))
total+=await save('wastebasket',sharp(from+'wastebasket.png').extract({left:154,top:96,width:716,height:852}).resize(573))

// The researcher in four cells at half size: her back and chair, her right
// forearm, the hand with the pencil, and her head. The forearm turns in the
// elbow along the fold of the sleeve, the hand in the cuff, the head in the
// collar. Each of them lies behind the part it turns in.
const whole=from+'researcher-whole.png'
const fold=[[1449,843],[1478,861],[1504,889],[1529,926],[1538,941],[1561,957],[1592,972]]
const collar=[[868,668],[900,652],[934,626],[980,640],[1030,646],[1080,640],[1112,625],[1140,648],[1190,668]]
const cuff=[[1440,784],[1456,772],[1476,762],[1503,757],[1526,762],[1545,773],[1560,784]]
const path=points=>'M'+points.map(p=>p.join()).join('L')
const lower=(points,d)=>points.map(([x,y])=>[x,y+d])
const cells=[
  {box:[522,190,1070,1744],cut:[path([...fold,[1640,960],[1640,540],[1352,540],[1352,732],[1398,784],[1426,806],[1446,834]])+'Z',path([...collar,[1260,600],[1260,150],[800,150],[800,600]])+'Z']},
  {box:[1430,740,170,250],keep:path([[1449,843],[1478,861],[1504,889],[1524,925],[1528,962],[1552,978],[1586,972],[1600,940],...cuff.toReversed(),[1440,835]])+'Z',line:path([[1449,843],[1478,861],[1504,889],[1524,925]])},
  {box:[1360,560,220,240],keep:path([[1361,560],[1361,745],[1400,762],...lower(cuff.slice(1,-1),16),[1580,760],[1580,560]])+'Z'},
  {box:[826,186,396,480],keep:path([[826,186],[1222,186],[1222,630],[1112,630],[1080,652],[1030,658],[980,652],[934,632],[826,632]])+'Z'}
]
let left=0
const sheet=[]
for(const {box:[x,y,w,h],cut=[],keep,line} of cells){
  const svg=(d,style)=>Buffer.from(`<svg width="${w}" height="${h}"><path transform="translate(${-x} ${-y})" d="${d}" ${style}/></svg>`)
  let cell=sharp(whole).extract({left:x,top:y,width:w,height:h}).composite([
    ...cut.map(d=>({input:svg(d,'fill="#fff"'),blend:'dest-out'})),
    ...keep?[{input:svg(keep,'fill="#fff"'),blend:'dest-in'}]:[]])
  cell=await cell.png().toBuffer()
  // Under the seat it's as dark as under the desk.
  if(!keep)cell=await sharp(cell).composite([{input:Buffer.from(`<svg width="${w}" height="${h}"><linearGradient id="g" x2="0" y2="1"><stop offset=".7" stop-color="#0a0a12" stop-opacity="0"/><stop offset=".84" stop-color="#0a0a12" stop-opacity=".62"/><stop offset="1" stop-color="#0a0a12" stop-opacity=".78"/></linearGradient><rect width="100%" height="100%" fill="url(#g)"/></svg>`),blend:'atop'}]).png().toBuffer()
  if(line)cell=await sharp(cell).composite([{input:svg(line,'fill="none" stroke="#2b1a14" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"')}]).png().toBuffer()
  sheet.push({input:await sharp(cell).resize(w/2,h/2).png().toBuffer(),left,top:0})
  console.log('cell at',left,'size',w/2,h/2)
  left+=w/2+4
}
total+=await save('researcher',sharp({create:{width:left,height:872,channels:4,background:'#0000'}}).composite(sheet))
console.log((total/1048576).toFixed(2)+' MB as webp')
