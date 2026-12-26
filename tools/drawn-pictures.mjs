// Finds when each picture file is really drawn on a canvas, and writes src/overture/drawn.json.
// The scenes' own lists also name what they only have to wait for: Claude's pages, textures,
// the other shape's desk. near.ts unpacks a picture just before it is drawn, so it needs the
// moments. Run it again when a chapter's times or paintings change. A picture with a wrong
// moment is drawn from its file, as every picture was before.
//   npm run drawn [-- --check] [--pages 6]
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
import {length} from '../src/december/timing.ts'

const file=new URL('../src/overture/drawn.json',import.meta.url)
const args=process.argv.slice(2),check=args.includes('--check'),pages=Number(args.includes('--pages')?args[args.indexOf('--pages')+1]:6)
// Wide and upright take turns. The rewind before the opening runs from -32 to 0.
const step=.1,shapes=[[1844,1037],[780,1688]],lead=32
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html']},logLevel:'error'})
await server.listen()
// Always in the same parts, so that the list doesn't depend on how many run at once.
const jobs=[],found=new Map,ahead=new Map,fine=new Set,part=(length+lead)/6
for(const shape of shapes)for(let a=-lead;a<length-.01;a+=part)jobs.push([a,Math.min(length,a+part),...shape])
async function visit(){
  // One each: a graphics process with the whole film's paintings runs full.
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
  // As on the site: with a soundtrack to stream, the chapters load and print their things on the way.
  // The offline film does some of that much earlier.
  const html='<meta name="film-audio" content="score.m4a"><meta name="film-cels" content="{}"><canvas id="screen"></canvas>'
  for(let job;job=jobs.shift();){
    // A new page for each: what a chapter prints depends on the shape of the picture.
    const page=await browser.newPage()
    page.on('pageerror',error=>{throw error})
    await page.route('**/drawn-pictures.html*',route=>route.fulfill({contentType:'text/html',body:html}))
    await page.goto(server.resolvedUrls.local[0]+'drawn-pictures.html')
    const {list,before,small}=await page.evaluate(async([from,to,w,h,step,lead])=>{
      const name=image=>new URL(image.currentSrc||image.src).pathname.slice(1).replace(/\.(webp|avif)$/,'')
      let waiting=0,seen,now=-Infinity;const before=[],list=[]
      // Some months make bitmaps of their own from the files. Wait for all of that, or the list
      // would depend on how fast this computer is.
      const counted=(object,key)=>{const own=object[key];object[key]=function(...v){waiting++;return own.apply(this,v).finally(()=>waiting--)}}
      counted(window,'createImageBitmap');counted(window,'fetch');counted(Response.prototype,'blob')
      const [{December},{loadArt},{loadCels,need,prefetch,busy,decode,drawnWhen},{loadArticle,Article},{Reading},{approach}]=await Promise.all(['december/reel','overture/film','overture/stream','previously/article','previously/screen','overture/near'].map(f=>import('/src/'+f+'.ts')))
      // near.ts puts its own drawImage in place first. This one goes over it and still sees the files.
      approach(-1e6,[])
      const draw=CanvasRenderingContext2D.prototype.drawImage
      // near.ts leaves these to the file.
      const fileOnly=c=>c.getContextAttributes().willReadFrequently||c.filter!=='none'
      const fine=new Set,large=new Map,scale=(c,image,v)=>{
        const m=c.getTransform(),[x,y]=v.length>4?[v[6]/v[2],v[7]/v[3]]:v.length>2?[v[2]/image.naturalWidth,v[3]/image.naturalHeight]:[1,1]
        return Math.max(Math.abs(x)*Math.hypot(m.a,m.b),Math.abs(y)*Math.hypot(m.c,m.d))
      }
      CanvasRenderingContext2D.prototype.drawImage=function(image,...v){
        if(image instanceof HTMLImageElement&&image.src&&!fileOnly(this)){
          if(seen)seen.add(name(image))
          else if(now>=from)before.push([name(image),Math.round(now/step)])
          // Below half its size on a smaller screen than this one, and not drawn large shortly before.
          if(scale(this,image,v)>=.75||now-large.get(name(image))<40)large.set(name(image),now)
          else if(this.imageSmoothingQuality!=='low')fine.add(name(image))
        }
        return draw.call(this,image,...v)
      }
      const canvas=document.getElementById('screen'),c=canvas.getContext('2d',{alpha:false})
      canvas.width=w;canvas.height=h
      const film=await December.load(canvas)
      const [art,room,pages]=await Promise.all([loadArt(),loadCels('may',['typing-room','empty-keys']),loadArticle()])
      drawnWhen({ahead:{},drawn:{},fine:[]})
      const reading=new Reading(new Article(pages),room,art)
      if(from<0)await Promise.all([...Object.values(pages),...Object.values(room),...Object.values(art)].filter(image=>image instanceof HTMLImageElement).map(decode))
      film.resize(w,h);reading.resize(c,w,h)
      const settled=async()=>{do await new Promise(resolve=>setTimeout(resolve));while(waiting||busy())}
      // The seconds before a stretch build what it needs. They belong to the stretch before.
      for(let i=Math.round(Math.max(-lead,from-20)/step);i*step<to;i++){
        now=i*step
        if(now>=0){await need(now,()=>{});prefetch(now,48);await settled()}
        seen=new Set
        if(now<0){c.save();reading.draw(c,w,h,now+lead,false);c.restore()}
        else{
          film.frameAt(now)
          // Its own work between two pictures comes sixty times a second.
          for(let k=0;k<step*60;k++)film.prepareNext?.(now+k/60)
        }
        if(now>=from)for(const name of seen)list.push([name,i])
        seen=undefined
        await settled()
      }
      return {list,before,small:[...fine]}
    },[...job,step,lead])
    for(const name of small)fine.add(name)
    for(const [all,some] of [[ahead,before],[found,list]])for(const [name,i] of some)(all.get(name)??all.set(name,new Set).get(name)).add(i)
    await page.close()
  }
  await browser.close()
}
try{await Promise.all(Array.from({length:pages},visit))}finally{await server.close()}

// Pauses of a second or less in between don't count. What is drawn once and never again has a moment, too.
const spans=all=>[...all].sort(([a],[b])=>a.localeCompare(b,'en')).map(([name,moments])=>{
  const list=[]
  for(const i of [...moments].sort((a,b)=>a-b))if(list.length&&i-list.at(-1)[1]<=1/step)list.at(-1)[1]=i;else list.push([i,i])
  return '    '+JSON.stringify(name)+':'+JSON.stringify(list.map(span=>span.map(i=>+(i*step).toFixed(1))))
}).join(',\n')
// `ahead` is what the scenes print, fold and mix for themselves before they begin. `fine` is what they
// draw small with better smoothing, without having drawn it large before (near.ts).
const text='{\n  "length":'+length+',\n  "ahead":{\n'+spans(ahead)+'\n  },\n  "drawn":{\n'+spans(found)+'\n  },\n  "fine":'+JSON.stringify([...fine].sort((a,b)=>a.localeCompare(b,'en')))+'\n}\n'
// What is printed on the way can move by a tenth or two of a second with the speed of the computer.
const like=(a,b)=>typeof a==='number'?Math.abs(a-b)<.3:a===b||typeof a==='object'&&Object.keys(a).join()===Object.keys(b??{}).join()&&Object.keys(a).every(k=>like(a[k],b[k]))
if(!check)await writeFile(file,text)
else if(!like(JSON.parse(text),JSON.parse(await readFile(file,'utf8')))){console.error('drawn.json is out of date. Run npm run drawn.\n'+text);process.exitCode=1}
console.log(found.size+' pictures, '+ahead.size+' for work ahead')
