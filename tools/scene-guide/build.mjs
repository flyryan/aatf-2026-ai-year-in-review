// Build a private, self-contained reviewer alongside the chapter MP4.
import {createHash} from 'node:crypto'
import {readFileSync,createReadStream,statSync,writeFileSync,renameSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {project} from './receiver.mjs'
import {printFields} from './sections.mjs'
import sharp from 'sharp'

const read=file=>readFileSync(file,'utf8')
const json=file=>JSON.parse(read(file))
const local=name=>read(new URL(name,import.meta.url))
const uri=(bytes,type)=>'data:'+type+';base64,'+bytes.toString('base64')
const image=file=>uri(readFileSync(file),file.endsWith('.svg')?'image/svg+xml':'image/webp')
const print=process.argv.includes('--pdf')
const month=process.argv.slice(2).find(arg=>arg!=='--pdf')??'october'
const connection=project(month)
const chapter=month[0].toUpperCase()+month.slice(1)
const directory='art/'+month+'/'
const {shots,duration}=json(directory+'cues.json')
const descriptions=json(directory+'guide.json')
const {records}=json('research/2026-catalog.json')
const title=chapter+' 2026'
const prefix='AATF-2026-'+chapter
const dest=prefix+'-Scenes.html',movie=prefix+'-Only.mp4'
const pdf='working/'+month+'/output/pdf/'+prefix+'-Scenes.pdf'
const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_chapters','-of','json',movie]))
if(Math.abs(Number(probe.format.duration)-duration)>.04)throw Error('Render the new cut before building its guide')
const hash=createHash('sha256')
for await(const bytes of createReadStream(movie))hash.update(bytes)
const cut=hash.digest('hex').slice(0,10)
const index=new Date('1 '+chapter+' 2026 UTC').getUTCMonth()+1
const plan='research/outline/'+String(index).padStart(2,'0')+'.json'
const outline=json(plan)
const stories=[outline,...outline.beats]
const scenes=[]
const rows=[]
const fields=print?printFields(chapter,shots,descriptions,json(directory+'captions.json')):null
let poster
for(const [i,shot] of shots.entries()){
  const {id,start,day}=shot, end=shots[i+1]?.start??duration
  const story=stories[i], desc=descriptions[id]
  const sources=story.refs.flatMap(key=>records.find(r=>r.id===key).sources)
  const link=desc.source?sources.find(s=>s.label===desc.source):sources[0]
  if(!link)throw Error('Check the source for '+id)
  const ref=link.url
  // The outline measures whole seconds between rounded downbeats. Keep
  // the fractional downbeats for thumbnails, chapter validation and notes.
  const span=Math.round(end)-Math.round(start)
  if(!desc||story.film.order!==i+1||story.film.seconds!==span||!(desc.at>=0&&desc.at<end-start)||
    !/^https?:/.test(ref)||probe.chapters.length&&Number(probe.chapters[i]?.start_time)!==start)
    throw Error('Check timing and source for '+id)
  const {merged}=desc
  if(merged&&(!merged.id||shots.some(s=>s.id===merged.id)||scenes.some(s=>s.merged?.id===merged.id)||
    !Number.isFinite(merged.offsetSeconds)||merged.offsetSeconds<0||merged.offsetSeconds>=end-start))
    throw Error('Check earlier scene and offset for '+id)
  // Pull the still from this exact export. A changed cut cannot silently
  // reuse a thumbnail from an earlier pass.
  const jpeg=execFileSync('ffmpeg',['-nostdin','-loglevel','error','-threads','3','-ss',String(start+desc.at),
    '-i',movie,'-frames:v','1','-c:v','mjpeg','-q:v','2','-f','image2pipe','pipe:1'],{maxBuffer:4*1024*1024})
  if(!i)poster=uri(await sharp(jpeg).resize(1280).jpeg({quality:94}).toBuffer(),'image/jpeg')
  const thumb=uri(await sharp(jpeg).resize(320).webp({quality:84}).toBuffer(),'image/webp')
  const row={id,number:i+1,title:desc.title,detail:desc.detail,day:desc.date??chapter.slice(0,3)+' '+day,
    start:Math.round(start*1000),end:Math.round(end*1000),ref}
  scenes.push({...row,merged,thumb})
  if(print)rows.push({...row,...fields[i],
    image:(await sharp(jpeg).resize(960).jpeg({quality:94}).toBuffer()).toString('base64')})
}
// The printable outline gets the public scene text and stills only. It
// never receives the receiver's credentials, review notes or drafts.
if(print){
  const credit=await sharp('public/brand/trendai.svg').resize(480).png().toBuffer()
  execFileSync('uv',['run','--python','3.12',fileURLToPath(new URL('paper.py',import.meta.url)),pdf],{
    input:JSON.stringify({title,cut,rows,credit:credit.toString('base64')}),stdio:['pipe','inherit','inherit']
  })
}
const printed=statSync(pdf,{throwIfNoEntry:false})?.mtimeMs
const current=printed&&[movie,directory+'guide.json',directory+'cues.json',directory+'captions.json',plan,'research/2026-catalog.json']
  .every(file=>statSync(file).mtimeMs<=printed)
let fonts=read('research/reader/reader.css').split(':root')[0]
for(const [tag,name] of Object.entries({bold:'Gotham-Bold.otf',black:'Gotham-Black.otf',mono:'jetbrains.woff2',body:'work.woff2'})){
  const type=name.endsWith('.otf')?'font/otf':'font/woff2'
  fonts=fonts.replace('@@'+tag+'@@',uri(readFileSync('public/fonts/'+name),type))
}
const guide={id:month,title,format:'Landscape',cut,duration:Math.round(duration*1000),scenes,
  posterTime:scenes[0].start+Math.round(descriptions[scenes[0].id].at*1000),
  target:'http://127.0.0.1:'+connection.port+connection.url,key:connection.key}
const parts={fonts,title,poster,movie,chapter,brand:image('public/brand/aatf.webp'),credit:image('public/brand/trendai.svg'),
  pdf:current?'<a href="'+pdf+'">PDF outline</a>':'',
  style:local('guide.css'),data:JSON.stringify(guide).replaceAll('<','\\u003c'),
  script:local('notes.mjs')+'\n'+local('guide.js')}
const html=local('template.html').replace(/@@(\w+)@@/g,(_,key)=>{
  if(!Object.hasOwn(parts,key))throw Error('Missing template value '+key)
  return parts[key]
})
writeFileSync(dest+'.tmp',html,{mode:0o600})
renameSync(dest+'.tmp',dest)
console.log(dest,'·',scenes.length,'scenes ·',cut)
