// The windows that the last tower gets after the first full cut, drawn from today's film: first
// the moments that had a note on December 24, as they are now, then seconds that the first full
// cut did not have. See src/ending/year/later.ts.
//   node --experimental-strip-types art/ending/year/later.mjs
import {createServer} from 'vite'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {mkdirSync,writeFileSync} from 'node:fs'
import {releasePage,filmCover,lead} from '../../../tools/previously-film.mjs'
import {at as december,start} from '../../../src/december/timing.ts'
import {at as station,landing,lasts,start as over} from '../../../src/ending/timing.ts'
import {cell,down,fresh,noted,size} from '../../../src/ending/year/later.ts'
const scene=(id,s)=>lead+start+december[id]+s,evenly=(from,to,n)=>Array.from({length:n},(_,i)=>from+(to-from)*(i+.5)/n)
// Up to November the film's clock is still the one of the notes. December has moved since.
const again=[42.8,84.2,98.5,191.4,364,414.6,484.5,491,561.4,585,612,877.5,944,1096.8,1160.2,1372.6,
  scene('qwen',7.6),scene('scanner',1),scene('agents',2.2),scene('oversight',7.6),scene('opus',2.6),scene('opus',23.3)]
const ending=lead+over,news=[scene('locks',4),...evenly(scene('vote',0),ending,11),...evenly(ending,ending+landing,6),
  ...evenly(ending+landing+station.lamp,ending+landing+station.lamp+lasts.lamp,8)]
if(again.length!==noted.length||news.length!==fresh)throw Error('later.ts counts other windows')
const root=new URL('../../../',import.meta.url).pathname,folder=root+'working/ending/build/names/later/',times=[...again,...news].map(t=>+t.toFixed(2))
mkdirSync(folder,{recursive:true})
const months=['january','february','march','april','may','june','july','august','september','october','november','december']
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html']},logLevel:'error',
  plugins:[{name:'film-opening',transformIndexHtml:{order:'pre',handler:html=>filmCover(releasePage(html),months)}}]})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']}),pictures=[]
try{
  const page=await browser.newPage({viewport:{width:1536,height:864}})
  page.on('pageerror',e=>console.log('error',e.message))
  await page.goto(server.resolvedUrls.local[0]+'december.html?capture')
  await page.waitForFunction(()=>window.capture,null,{timeout:180000})
  await page.evaluate(async()=>{await document.fonts.ready;performance.now=()=>0})
  for(const [i,t] of times.entries()){
    const url=await page.evaluate(async t=>{
      await window.capture(Math.max(0,t-.2),1536,864);await window.capture(t,1536,864)
      return (window.shown?.()??document.getElementById('screen')).toDataURL('image/png')
    },t)
    pictures.push(Buffer.from(url.split(',')[1],'base64'))
    await sharp(pictures[i]).resize(512).jpeg({quality:88}).toFile(folder+String(i).padStart(2,'0')+'.jpg')
  }
}finally{await browser.close();await server.close()}
// Every cell goes on past its own edge, so that no neighbour shines in.
const {w,h,g,across}=cell,cells=await Promise.all(pictures.map(p=>sharp(p).resize(w,h,{fit:'fill',kernel:'lanczos3'}).removeAlpha()
  .extend({top:g,bottom:g,left:g,right:g,extendWith:'copy'}).png().toBuffer()))
const sheet=await sharp({create:{width:size[0],height:size[1],channels:3,background:'#000'}})
  .composite(cells.map((input,i)=>({input,left:i%across*(w+2*g),top:Math.floor(i/across)*(h+2*g)}))).png().toBuffer()
await sharp(sheet).png().toFile(folder+'sheet.png')
const made=await sharp(sheet).avif({quality:58,effort:6,chromaSubsampling:'4:4:4'}).toFile(root+'public/ending/year/later.avif')
writeFileSync(folder+'times.json',JSON.stringify(times))
console.log(cells.length+' windows in '+down+' rows, '+(made.size/1024).toFixed(0)+' KB')
