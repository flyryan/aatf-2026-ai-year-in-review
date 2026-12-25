// The whole film, played by its own code on canvases that draw nothing and keep
// account of every piece of a picture they are asked for. A piece that reaches past
// its picture is cut there, and the place it goes to has to be cut alike. Safari on
// an iPad left the place as it was, and the fox in October stood twice as tall until
// its page had turned. So the film may never ask for such a piece: see within() in
// src/overture/paint.ts.
//   node tests/pieces.mjs                 the whole film in four shapes, five pictures a second
//   node tests/pieces.mjs 1150:1200:.05   these seconds of the released film
import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'

const root=fileURLToPath(new URL('..',import.meta.url))
const shapes=[[1920,1080],[1440,1080],[1080,1920],[2160,1000]]

// Runs in the page before the film does.
function paper(){
  // The ways the film keeps for Safari are the ones that matter here.
  Object.defineProperty(Navigator.prototype,'vendor',{get:()=>'Apple Computer, Inc.'})
  const found=window.found=new Map()
  function look(image,...n){
    if(n.length!==8)return
    let [x,y,w,h]=n
    if(w<0){x+=w;w=-w}if(h<0){y+=h;h=-h}
    const W=image.naturalWidth??image.videoWidth??image.displayWidth??image.width,H=image.naturalHeight??image.videoHeight??image.displayHeight??image.height
    const over=Math.max(-x,-y,x+w-W,y+h-H)
    if(over<=.001)return
    const where=Error().stack.split('\n').filter(l=>l.includes('/src/')).slice(0,3).map(l=>l.trim().replace(/^at /,'').replace(/https?:\/\/[^/]+\/src\//,'').replace(/\?[^:)]*/,'')).join(' < ')
    const old=found.get(where)??{over:0,times:[]}
    if(old.times.at(-1)!==window.now)old.times.push(window.now)
    if(over>old.over)Object.assign(old,{over,text:over.toFixed(2)+' too far at '+window.now+', '+[x,y,w,h].map(v=>+v.toFixed(2)).join(' ')+' of '+W+'x'+H})
    found.set(where,old)
  }
  // While the film loads it reads some of its pictures, so there it draws. Once it
  // plays nothing reaches a canvas any more, and only its own code takes time.
  const none=()=>{},pens=[CanvasRenderingContext2D,OffscreenCanvasRenderingContext2D].map(t=>t.prototype)
  for(const p of pens){
    const draw=p.drawImage
    p.drawImage=function(...n){look(...n);return draw.apply(this,n)}
  }
  window.dry=()=>{
    for(const p of pens){
      for(const name of ['fill','stroke','fillRect','strokeRect','clearRect','fillText','strokeText','putImageData','clip'])p[name]=none
      p.drawImage=look
      p.getImageData=(x,y,w,h)=>new ImageData(Math.max(1,Math.abs(w)),Math.max(1,Math.abs(h)))
    }
    for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','clear','readPixels','generateMipmap'])WebGL2RenderingContext.prototype[name]=none
  }
}

// 3, 3.2, 3.4, 9 as 3-3.4 9
function runs(times){
  const list=[]
  for(const t of times)if(list.length&&t-list.at(-1)[1]<=1)list.at(-1)[1]=t;else list.push([t,t])
  return list.map(([a,b])=>a===b?a:a+'-'+b).join(' ')
}

export async function pieces(spans,sizes=shapes){
  const {createServer}=await import('vite')
  const server=await createServer({root,server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html']},logLevel:'error',cacheDir:'node_modules/.vite-pieces'})
  await server.listen()
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
  const found=new Map();let frames=0
  try{
    const page=await browser.newPage(),faults=[]
    page.on('pageerror',e=>faults.push(e.message))
    await page.addInitScript(paper)
    await page.route('**/stage.html*',r=>r.fulfill({contentType:'text/html',body:'<meta name="film-rewind" content="on"><link rel="stylesheet" href="/src/december/december.css"><canvas id="screen"></canvas>'}))
    await page.goto(server.resolvedUrls.local[0]+'stage.html?capture')
    // As in src/previously/player.ts: the rewind and then the year.
    const length=await page.evaluate(async()=>{
      window.now='the start'
      const [{December},{length},{loadArt},{loadCels},{loadArticle,Article},{Reading}]=await Promise.all(['december/reel','december/timing','overture/film','overture/stream','previously/article','previously/screen'].map(f=>import('/src/'+f+'.ts')))
      const canvas=document.getElementById('screen'),c=canvas.getContext('2d',{alpha:false})
      const [film,art,room,articles]=await Promise.all([December.load(canvas),loadArt(),loadCels('may',['typing-room','empty-keys']),loadArticle()])
      const reading=new Reading(new Article(articles),room,art),lead=32
      window.size=(w,h)=>{canvas.width=w;canvas.height=h;film.resize(w,h);reading.resize(c,w,h)}
      window.play=t=>{
        window.now=t
        if(t<lead){reading.draw(c,canvas.width,canvas.height,t,false);return}
        film.prepareNext(t-lead);film.frameAt(t-lead)
      }
      film.prepare();window.dry()
      return length+lead
    })
    for(const [i,[w,h]] of sizes.entries()){
      await page.evaluate(([w,h])=>window.size(w,h),[w,h])
      for(const [from,to,step] of spans(i,length))for(let a=from;a<to;a+=40*step){
        frames+=await page.evaluate(async({a,step,to})=>{
          let n=0
          for(;n<40&&a+n*step<to;n++)window.play(+(a+n*step).toFixed(3))
          await new Promise(go=>setTimeout(go))
          return n
        },{a,step,to})
      }
      for(const [where,{text,times}] of await page.evaluate(()=>[...window.found].map(([where,{text,times}])=>[where,{text,times}]).concat(window.found.clear()??[])))
        found.set(where,[...found.get(where)??[where],'  '+w+'x'+h+': '+text+' | '+runs(times)])
    }
    assert.deepEqual(faults,[])
  }finally{await browser.close();await server.close()}
  return {frames,found:[...found.values()].map(lines=>lines.join('\n'))}
}

if(process.env.NODE_TEST_CONTEXT)test('the film never asks for a piece of a picture that reaches past the picture',{timeout:600000},async()=>{
  // One picture a second in each shape, and each shape a quarter of a second on.
  const {frames,found}=await pieces((i,length)=>[[i*.25,length,1]])
  assert.ok(frames>7000)
  // Astra's glass mirrors the picture beside it, a little past its edge. Its film stays as it was released.
  assert.deepEqual(found.filter(f=>!f.startsWith('Listening.draw (astra/')),[])
})
else if(process.argv[1]===fileURLToPath(import.meta.url)){
  const spans=process.argv.slice(2).map(s=>s.split(':').map(Number)),since=Date.now()
  const {frames,found}=await pieces((i,length)=>spans.length?spans.map(([a,b=a+.01,step=.2])=>[a,b,step]):[[0,length,.2]])
  for(const line of found)console.log(line)
  console.log(frames+' pictures in '+Math.round((Date.now()-since)/1000)+' s, '+found.length+' places that reach outside')
  assert.equal(found.length,0)
}
