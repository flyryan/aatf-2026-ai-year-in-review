// Build a frozen, public-only edition from AI News Daily. No production jobs.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import sharp from 'sharp'
const root='https://news.aatf.ai/data/', cache='working/late'
const local=process.env.NEWS_ARCHIVE || '../ai-news/web/data'
const fixed=process.argv.includes('--snapshot')
const index='working/reference/archive.json'
for(const dir of [cache,'working/reference','src/content','public/art','public/days'])await mkdir(dir,{recursive:true})
async function remote(file){
 const response=await fetch(root+file,{signal:AbortSignal.timeout(30000)})
 if(!response.ok) throw new Error(file+' returned '+response.status)
 return Buffer.from(await response.arrayBuffer())
}
const manifest=fixed?await readFile(index):await remote('index.json')
const reports=JSON.parse(manifest).dates.filter(d=>d.date>='2026-01-02'&&d.date<='2027-01-01').sort((a,b)=>a.date.localeCompare(b.date))
const days=[], tiles=[], col=20, tw=192, th=84
const localDates=new Map(JSON.parse(await readFile(join(local,'index.json')).catch(()=> '{"dates":[]}')).dates.map(d=>[d.date,d]))
async function get(record,name){
 const day=record.date
 if(JSON.stringify(localDates.get(day))===JSON.stringify(record)){
   const data=await readFile(join(local,day,name)).catch(()=>null)
   if(data)return data
 }
 const path=join(cache,day+(name.endsWith('webp')?'.webp':'.json'))
 if(fixed){const saved=await readFile(path).catch(()=>null);if(saved)return saved}
 const bytes=await remote(day+'/'+name)
 await writeFile(path,bytes)
 return bytes
}
async function collect(r,i){
 const date=new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10)
 const [summary,original]=await Promise.all([get(r,'summary.json'),get(r,'hero.webp')])
 // Review-only art correction. Never modify the news site's original.
 let art=original
 if(date==='2026-03-21'){
   const revision=createHash('sha256').update(original).digest('hex')
   if(revision!=='f9e4b6cec423e45720837df33678caae2d672ba4988a2f1a423aab6dfff2bce2')
     throw new Error('The March 21 cover changed. Check the placement of the mouth correction.')
   art=await sharp(original).composite([{input:'art/overrides/march-smile.png',left:828,top:340}]).png().toBuffer()
 }
 const d=JSON.parse(summary)
 if(d.coverage_date!==date||d.date!==r.date)throw new Error('Unexpected or missing coverage on '+date)
 if(!d.top_topics.length)throw new Error('Missing topics '+date)
 days[i]={date,report:d.date,count:r.total_items,topics:d.top_topics.map(t=>t.name).filter(Boolean)}
 await sharp(art).resize(448,196,{fit:'cover'}).webp({quality:77,effort:5}).toFile('public/days/'+date+'.webp')
 tiles[i]={input:await sharp(art).resize(tw,th,{fit:'cover'}).png().toBuffer(),left:i%col*tw,top:Math.floor(i/col)*th}
}
for(let i=0;i<reports.length;i+=4)await Promise.all(reports.slice(i,i+4).map((r,j)=>collect(r,i+j)))
if(!days.length)throw new Error('No data')
const rows=Math.ceil(days.length/col)
const out=await sharp({create:{width:tw*col,height:th*rows,channels:3,background:'#0b182c'}}).composite(tiles).webp({quality:78,effort:5}).toBuffer()
await writeFile('public/art/atlas.webp',out)
await writeFile('src/content/days.json',JSON.stringify({col,rows,days},null,2)+'\n')
if(!fixed)await writeFile(index,manifest)
console.log(days.length+' days through',days.at(-1).date,days.reduce((sum,d)=>sum+d.count,0),'items, atlas',out.length)

