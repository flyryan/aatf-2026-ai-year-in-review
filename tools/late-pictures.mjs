// Finds the paintings that are first seen in the middle of their scene, more than
// two seconds after its start, and writes src/overture/late.json. Safari drops the
// pixels of a painting that nobody draws, so stream.ts unpacks these once more just
// before they are seen. Run it again when a chapter's times or paintings change.
//   node tools/late-pictures.mjs [--check] [--pages 4]
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
import {at,length,start} from '../src/december/timing.ts'

const file=new URL('../src/overture/late.json',import.meta.url)
const args=process.argv.slice(2),check=args.includes('--check'),pages=Number(args.includes('--pages')?args[args.indexOf('--pages')+1]:4)
const step=.1,settled=2,large=150_000
// Astra's and Claude's films look after their own paintings.
const films=[[at.astra,at.scanner],[at.opus,at.pretraining]].map(cuts=>cuts.map(t=>start+t))
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html']},logLevel:'error'})
await server.listen()
const found=[]
let queue
// A browser each: the whole film's paintings in one are enough for its graphics process.
async function visit(){
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']}),page=await browser.newPage()
  page.on('pageerror',error=>{throw error})
  // A capture has every painting up front and registers no scenes, so they are written down here.
  await page.addInitScript(()=>{window.scenes=[]})
  await page.route('**/late-pictures.html*',route=>route.fulfill({contentType:'text/html',body:'<canvas id="screen"></canvas>'}))
  await page.route('**/src/overture/stream.ts*',async route=>{
    const reply=await route.fetch(),code=await reply.text(),mark=/if\s*\(!streaming\)\s*return prepare\?\.\(\)/
    if(!mark.test(code))throw Error('scene() in stream.ts has changed')
    route.fulfill({response:reply,body:code.replace(mark,'window.scenes.push({start,images:images.filter(i=>i instanceof HTMLImageElement)});$&')})
  })
  // Some months register theirs for the hosted film only.
  await page.route(/\/src\/\w+\/(film|reel)\.ts/,async route=>{
    const reply=await route.fetch()
    route.fulfill({response:reply,body:(await reply.text()).replace(/if\s*\(streaming\)\s*\{/g,'{')})
  })
  await page.goto(server.resolvedUrls.local[0]+'late-pictures.html?capture')
  // As large as the player draws it on an iPad Pro. In small pictures some scenes use bitmaps of their own.
  const starts=await page.evaluate(async()=>{
    const {December}=await import('/src/december/reel.ts'),canvas=document.getElementById('screen')
    window.film=await December.load(canvas);canvas.width=1844;canvas.height=1383;film.resize(1844,1383);film.prepare()
    const draw=CanvasRenderingContext2D.prototype.drawImage,make=createImageBitmap
    window.waiting=0
    window.createImageBitmap=(...v)=>{waiting++;return make(...v).finally(()=>waiting--)}
    CanvasRenderingContext2D.prototype.drawImage=function(image,...v){window.seen?.(image);return draw.call(this,image,...v)}
    scenes.sort((a,b)=>a.start-b.start)
    return scenes.map(s=>s.start)
  })
  queue??=starts.map((begin,i)=>[i,begin,starts.find(next=>next>begin+.01)??length])
    .filter(([,begin])=>!films.some(([from,to])=>begin>=from-.01&&begin<to-.01))
  for(let job;job=queue.shift();)found.push(...await page.evaluate(async([i,start,end,step,settled,large])=>{
    const missing=new Set(scenes[i].images.filter(image=>image.naturalWidth*image.naturalHeight>large)),list=[]
    let now
    window.seen=image=>{
      if(now<start||!missing.delete(image)||now<=start+settled)return
      list.push([+now.toFixed(2),new URL(image.currentSrc||image.src).pathname.slice(1).replace(/\.\w+$/,'')])
    }
    // The bitmaps of the scene are made during the seconds before it.
    for(now=Math.max(0,start-3);now<end&&missing.size;now=now<start?Math.min(start,now+.3):now+step){
      film.prepareNext?.(now);film.frameAt(now)
      do await new Promise(resolve=>setTimeout(resolve));while(waiting)
    }
    window.seen=undefined
    return list
  },[...job,step,settled,large]))
  await browser.close()
}
try{
  await Promise.all(Array.from({length:pages},visit))
}finally{await server.close()}

const moments=new Map
for(const [time,name] of found.sort(([a,x],[b,y])=>a-b||x.localeCompare(y)))moments.set(time,[...moments.get(time)??[],name])
const text='[\n'+[...moments].map(([time,names])=>'  '+JSON.stringify([time,...names])).join(',\n')+'\n]\n'
if(!check)await writeFile(file,text)
else if(await readFile(file,'utf8')!==text){console.error('late.json is out of date. Run node tools/late-pictures.mjs.\n'+text);process.exitCode=1}
console.log(found.length+' paintings at '+moments.size+' moments')
