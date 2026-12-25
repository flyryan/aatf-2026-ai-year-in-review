// Twelve panes in the hall, one for each chapter of the film: a still of each.
//   node --experimental-strip-types art/ending/open/months.mjs
// Seconds are those of the released film. Writes public/ending/open/m01.webp …
import {createServer} from 'vite'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {mkdirSync} from 'node:fs'
const at=[65,114.5,148,214,243,424,549.5,618.5,768,942,1481,1762],w=768,h=432,out='public/ending/open/'
mkdirSync(out,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html']},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1600,height:900}}),cells=[]
  page.on('pageerror',e=>console.log('error',e.message))
  await page.goto(server.resolvedUrls.local[0]+'december.html?capture')
  await page.waitForFunction(()=>window.capture,null,{timeout:120000})
  await page.evaluate(()=>document.fonts.ready)
  for(const [i,t] of at.entries()){
    const png=Buffer.from(await page.evaluate(async t=>{await window.capture(t,1920,1080);return document.getElementById('screen').toDataURL('image/png').split(',')[1]},t-32),'base64')
    const small=sharp(png).resize(w,h,{kernel:'lanczos3'})
    await small.clone().webp({quality:80,effort:6}).toFile(out+'m'+String(i+1).padStart(2,'0')+'.webp')
    cells.push(await small.resize(480,270).png().toBuffer())
  }
  mkdirSync('working/ending/build/hall',{recursive:true})
  await sharp({create:{width:1920,height:810,channels:3,background:'#000'}}).composite(cells.map((input,i)=>({input,left:i%4*480,top:Math.floor(i/4)*270}))).jpeg({quality:88}).toFile('working/ending/build/hall/months.jpg')
}finally{await browser.close();await server.close()}
