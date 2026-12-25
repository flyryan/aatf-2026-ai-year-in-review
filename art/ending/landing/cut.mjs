// node --experimental-strip-types art/ending/landing/cut.mjs OUT 1920x1080 — the film's last pictures and the landing's first
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {start} from '../../../tools/ending/place.mjs'
const [out,size]=process.argv.slice(2),[w,h]=size.split('x').map(Number)
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>console.log('[error]',e.message))
  await page.goto(server.resolvedUrls.local[0]+'ending.html?capture&landing');await page.waitForFunction(()=>window.film&&window.capture,null,{timeout:300000})
  for(const [i,t] of [-2/60,-1/60,0,1/60,2/60,.1,.1+1/60,.2].entries()){
    const d=await page.evaluate(async({t,w,h,start})=>{
      window.film.resize(w,h);for(let i=0;i<3;i++){window.film.frameAt(start+t+(2-i)*1e-6);await new Promise(go=>setTimeout(go,30))}
      const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(window.film.shown,0,0);return c.toDataURL('image/png').slice(22)
    },{t,w,h,start})
    writeFileSync(out+'/'+i+'.png',Buffer.from(d,'base64'))
  }
}finally{await browser.close();await server.close()}
