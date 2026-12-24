// Somebody jumps on in the middle of a preparation. Does every station give back
// what it took from the graphics card? Each one is stopped at eight places, then
// built and dropped whole, and what is left on the card is counted.
//   python3 working/opus/far.py . --as LANE --gpu -- node tools/ending/leak.mjs [station ...]
import {createServer} from 'vite'
import {chromium} from 'playwright'
const only=process.argv.slice(2)
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']})
try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  page.on('console',m=>{if(['error','warning'].includes(m.type())&&!/ReadPixels/.test(m.text()))console.log(m.type(),m.text().slice(0,500))});page.on('pageerror',e=>console.log('pageerror',e.message))
  // Only the credits' own canvas counts: the landing prepares its glass meanwhile.
  await page.addInitScript(()=>{
    const p=WebGL2RenderingContext.prototype;window.live={}
    for(const [kind,make,free] of [['texture','createTexture','deleteTexture'],['buffer','createBuffer','deleteBuffer'],['program','createProgram','deleteProgram'],['target','createFramebuffer','deleteFramebuffer'],['array','createVertexArray','deleteVertexArray']]){
      window.live[kind]=0;const a=p[make],b=p[free]
      p[make]=function(){if(this.canvas.id==='hall')window.live[kind]++;return a.call(this)};p[free]=function(x){if(x&&this.canvas.id==='hall')window.live[kind]--;return b.call(this,x)}
    }
  })
  await page.goto(server.resolvedUrls.local[0]+'ending.html?size=960x540')
  await page.waitForFunction(()=>window.film,null,{timeout:120000})
  const out=await page.evaluate(async only=>{
    window.requestAnimationFrame=()=>0
    const f=window.film,c=(f.resize(960,540),f.reel),rows=[],live=()=>({...window.live})
    while(!c.set){if(c.step(0)==='wait')await new Promise(g=>setTimeout(g,4))}
    for(const p of c.places)c.drop(p)
    const run=async(p,stop)=>{
      p.steps=c.build(p);let n=0
      for(;;){if(n>=stop)break;const r=p.steps.next();if(r.done)break;if(r.value==='wait')await new Promise(g=>setTimeout(g,4));else n++}
      c.drop(p);await new Promise(g=>setTimeout(g,80));return n
    }
    for(const p of c.places)if(!only.length||only.includes(p.id)){
      // Once whole: what several stations share may stay.
      const whole=await run(p,1e9);await run(p,1e9);const base=live(),bad=[]
      for(const part of [.02,.1,.2,.35,.5,.65,.8,.95]){
        await run(p,Math.max(1,Math.round(whole*part)));const now=live()
        const more=Object.keys(now).filter(k=>now[k]>base[k]).map(k=>k+' +'+(now[k]-base[k]));if(more.length)bad.push(part+': '+more.join(', '));Object.assign(base,now)
      }
      const a=live();await run(p,1e9);const b=live()
      rows.push(p.id+' '+whole+' steps, '+(bad.join(' | ')||'nothing left')+'; a whole build and drop leaves '+(Object.keys(b).filter(k=>b[k]>a[k]).map(k=>k+' +'+(b[k]-a[k])).join(', ')||'nothing')+'   now '+JSON.stringify(b))
    }
    return rows
  },only)
  console.log(out.join('\n'))
  if(out.some(r=>/ \+\d/.test(r))){console.log('FAILED: something stays on the card');process.exitCode=1}
}finally{await browser.close();await server.close()}
