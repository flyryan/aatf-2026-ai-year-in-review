// His paw is lit while he counts the terminals and when he points at the red plane. The
// sheets for that are painted ahead. A new canvas in the middle of a gesture would hold
// it up, on a phone most of all. This plays both on the hosted page's own way through the
// film and writes down every canvas that is made, Safari's smaller copies included.
import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'

const root=fileURLToPath(new URL('..',import.meta.url))
// Runs in the page before the film does.
function count(){
  Object.defineProperty(Navigator.prototype,'vendor',{get:()=>'Apple Computer, Inc.'})
  const made=window.made=[],note=()=>made.push([window.now,Error().stack.split('\n').filter(l=>l.includes('/src/')).slice(0,4).map(l=>l.trim().split(' ')[1]).join(' < ')])
  const create=document.createElement.bind(document)
  document.createElement=(name,...n)=>{if(name==='canvas')note();return create(name,...n)}
  window.OffscreenCanvas=class extends OffscreenCanvas{constructor(...n){super(...n);note()}}
}

test('no canvas is made while his paw is lit',{timeout:300000},async()=>{
  const {createServer}=await import('vite')
  const server=await createServer({root,server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html']},logLevel:'error',cacheDir:'node_modules/.vite-lamps'})
  await server.listen()
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
  try{
    for(const [w,h] of [[390,844],[360,880],[1170,2532],[844,390],[820,1180],[1024,768],[1280,720],[1920,1080],[2560,1440]]){
      const page=await browser.newPage(),faults=[]
      page.on('pageerror',e=>faults.push(e.message))
      await page.addInitScript(count)
      await page.route('**/stage.html*',r=>r.fulfill({contentType:'text/html',body:'<meta name="film-audio" content="none"><link rel="stylesheet" href="/src/december/december.css"><canvas id="screen"></canvas>'}))
      await page.goto(server.resolvedUrls.local[0]+'stage.html')
      await page.evaluate(async([w,h])=>{
        const [{January},{busy,need,prefetch}]=await Promise.all(['january/reel','overture/stream'].map(f=>import('/src/'+f+'.ts')))
        const film=await January.load(document.getElementById('screen'))
        film.resize(w,h)
        // Whoever starts here, and then the pictures from one second to another.
        window.start=async t=>{
          window.now='before '+t
          await need(t,()=>{});prefetch(t)
          while(busy())await new Promise(go=>setTimeout(go,8))
        }
        window.play=(from,to)=>{
          window.made.length=0
          for(let t=from;t<to;t+=1/60){window.now=+t.toFixed(3);film.frameAt(t)}
          return window.made.splice(0)
        }
      },[w,h])
      const start=t=>page.evaluate(t=>window.start(t),t),play=(from,to)=>page.evaluate(([a,b])=>window.play(a,b),[from,to])
      const size=w+'x'+h
      await start(5)
      assert.deepEqual(await play(5,12.5),[],size+', the terminals')
      await start(56)
      assert.deepEqual(await play(63,68.1),[],size+', the red plane')
      // By now they are put away. Whoever goes back has them again before the paw moves.
      const again=await play(60,68.1)
      assert.ok(again.length>8,size+', put away')
      assert.deepEqual(again.filter(([t])=>t>=63),[],size+', the red plane once more')
      assert.deepEqual(faults,[])
      await page.close()
    }
  }finally{await browser.close();await server.close()}
})
