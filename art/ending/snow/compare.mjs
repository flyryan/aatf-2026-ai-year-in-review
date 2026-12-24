// The finished shot of this station beside the film's own frame, and the monitor
// close up. Film, station, difference four times enlarged:
//   python3 working/opus/far.py . --as SNOW --gpu --bring working/ending/build/snow -- node art/ending/snow/compare.mjs
import {createServer} from 'vite'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {mkdirSync} from 'node:fs'
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']}),out='working/ending/build/snow/compare'
mkdirSync(out,{recursive:true})
try{
  const page=await browser.newPage()
  page.on('pageerror',e=>console.log('[error]',e.message));page.on('console',m=>{if(m.type()==='error')console.log('[error]',m.text().slice(0,900))})
  await page.goto(server.resolvedUrls.local[0]+'ending.html?only=snow&capture');await page.waitForFunction(()=>window.capture,null,{timeout:300000})
  const ask=(t,w,h)=>page.evaluate(async([t,w,h])=>(await import('/art/ending/snow/compare.ts')).both(t,w,h),[t,w,h])
  const triple=async(both,crop,file,down)=>{
    const [a,b]=await Promise.all(both.map(s=>sharp(Buffer.from(s,'base64')).removeAlpha().extract(crop).toBuffer()))
    const diff=await sharp(a).composite([{input:b,blend:'difference'}]).toBuffer(),{channels}=await sharp(diff).stats()
    console.log(file,'mean difference',(channels.slice(0,3).reduce((s,c)=>s+c.mean,0)/3).toFixed(2),'of 255')
    const {width,height}=crop,at=i=>down?{left:0,top:height*i}:{left:width*i,top:0}
    await sharp({create:{width:down?width:width*3,height:down?height*3:height,channels:3,background:'#000'}}).composite([{input:a,...at(0)},{input:b,...at(1)},{input:await sharp(diff).linear(4,0).toBuffer(),...at(2)}]).jpeg({quality:90}).toFile(out+'/'+file+'.jpg')
  }
  for(const t of [1.0,2.75,4.3,6.4])await triple(await ask(t,1600,900),{left:356,top:0,width:1244,height:900},'shot-'+t,true)
  // By day, as night falls, and in the snow.
  for(const t of [2.75,4.12,5.9,9.2])await triple(await ask(t,2880,1620),{left:960,top:360,width:940,height:800},'monitor-'+t,false)
}finally{await browser.close();await server.close()}
