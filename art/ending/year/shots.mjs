// Contact sheets of the two stations.
// WEBKIT=1 in front takes them in WebKit (on a Mac).
//   node --experimental-strip-types art/ending/year/shots.mjs <station> <name> <WxH> <columns> <t> <t> ...   or  a:b:step
import {createServer} from 'vite'
import {chromium,webkit} from 'playwright'
import sharp from 'sharp'
import {mkdirSync} from 'node:fs'
const [id,name,size,cols,...list]=process.argv.slice(2),[w,h]=size.split('x').map(Number),out='working/ending/build/names/'
const times=list.flatMap(s=>{const [a,b,c]=s.split(':').map(Number);if(b===undefined)return [a];const r=[];for(let t=a;t<=b+1e-6;t+=c)r.push(+t.toFixed(3));return r})
mkdirSync(out,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html','src/ending/year/look.html']},logLevel:'error'})
await server.listen()
const browser=process.env.WEBKIT?await webkit.launch():await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:Math.min(w,1600),height:Math.min(h,1000)}})
  page.on('pageerror',e=>console.log('error',e.message.slice(0,1500)));page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,1800))})
  await page.goto(server.resolvedUrls.local[0]+'src/ending/year/look.html?id='+id+'&w='+w+'&h='+h+(process.env.ALL?'&all':''))
  await page.waitForFunction(()=>window.begin,null,{timeout:120000})
  const t0=Date.now();await page.evaluate(t=>window.begin(t),times[0]);console.log('ready in',Date.now()-t0,'ms')
  const cells=[],scale=Number(process.env.CELL??(h>w?230:480)),ch=Math.round(scale*h/w)
  for(const t of times){
    const png=Buffer.from(await page.evaluate(async t=>{await window.show(t);return document.getElementById('c').toDataURL('image/png').split(',')[1]},t),'base64')
    if(process.env.FULL)await sharp(png).jpeg({quality:90}).toFile(out+name+'-'+t+'.jpg')
    cells.push(await sharp(png).resize(scale-4,ch-4).composite([{input:Buffer.from('<svg width="90" height="22"><rect width="62" height="20" fill="#000a"/><text x="5" y="15" font-family="monospace" font-size="13" fill="#fff">'+t.toFixed(2)+'</text></svg>'),left:0,top:0}]).png().toBuffer())
  }
  const n=Number(cols),file=out+name+'.jpg'
  await sharp({create:{width:n*scale,height:Math.ceil(cells.length/n)*ch,channels:3,background:'#000'}})
    .composite(cells.map((input,i)=>({input,left:i%n*scale+2,top:Math.floor(i/n)*ch+2}))).jpeg({quality:88}).toFile(file)
  console.log(file)
}finally{await browser.close();await server.close()}
