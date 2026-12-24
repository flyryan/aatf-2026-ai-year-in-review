// How long one picture takes on this machine's own graphics card:
//   python3 working/opus/turn.py node tools/ending/speed.mjs snow 4,10,20 [2752x2064] [webkit|chromium]
// Draws twenty pictures around each moment and waits for the card after each.
import {createServer} from 'vite'
import * as browsers from 'playwright'
const [only,at='1',size='2752x2064',which='webkit']=process.argv.slice(2),[w,h]=size.split('x').map(Number)
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await browsers[which].launch(which==='chromium'?{channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-features=Metal']}:{})
try{
  const page=await browser.newPage({viewport:{width:Math.round(w/2),height:Math.round(h/2)},deviceScaleFactor:2})
  page.on('pageerror',e=>console.log('[error]',e.message))
  page.on('console',m=>{if(m.type()==='error')console.log('[error]',m.text().slice(0,600))})
  await page.goto(server.resolvedUrls.local[0]+'ending.html'+(only==='all'?'':'?only='+only))
  await page.waitForFunction(()=>window.film,null,{timeout:300000})
  const out=await page.evaluate(async({at,w,h,all})=>{
    const f=window.film,rows=[]
    f.resize(w,h)
    for(const t of at){
      const t0=all?1836+window.credits+t:t
      if(all){await f.reel.ready(t)}
      const c=f.shown,g=c.getContext('webgl2'),px=new Uint8Array(4),times=[]
      for(let i=0;i<24;i++){
        const a=performance.now();f.frameAt(t0+i/60);const b=performance.now()
        g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);const e=performance.now()
        if(i>3)times.push([b-a,e-a])
        await new Promise(go=>setTimeout(go,1))
      }
      const mid=k=>times.map(x=>x[k]).sort((a,b)=>a-b)[10].toFixed(1)
      rows.push(t+' s: '+mid(1)+' ms, of it script '+mid(0)+'  at '+c.width+'x'+c.height+'  '+(g.getParameter(g.RENDERER)))
    }
    return rows
  },{at:at.split(',').map(Number),w,h,all:only==='all'})
  console.log(only+' in '+which+'\n'+out.join('\n'))
}finally{await browser.close();await server.close()}
