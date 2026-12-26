// node art/ending/lamp/sheet.mjs
// The film's own page with its cut edges, as a picture: what lies in the light study in Blender.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
const out='working/ending/lamp/light';mkdirSync(out,{recursive:true})
const s=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},logLevel:'error',cacheDir:'node_modules/.vite-ending'});await s.listen()
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
try{const p=await b.newPage();p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log(e.message))
  await p.goto(s.resolvedUrls.local[0]+'ending.html?capture');await p.waitForFunction(()=>window.capture,null,{timeout:120000})
  for(const phone of [false,true]){const o=await p.evaluate(async phone=>{
    const {Page,dot,dotSize,dots,prepareDots,size}=await import('/src/ending/landing/page.ts'),{sheet}=await import('/src/overture/paint.ts')
    const load=async n=>{const i=new Image();i.src='/'+n;await i.decode();return i}
    const [stock,crest,desk]=await Promise.all(['overture/stock.webp','brand/aatf.webp','ending/landing/desk.webp'].map(load))
    const g=prepareDots(phone);while(!g.next().done);
    const {sheet:book}=new Page({stock,crest,desk}).cover(phone),c=sheet(book.width,book.height);c.drawImage(book,0,0);c.scale(3,3);c.translate(12,12)
    for(const [i,[x,y]] of dots(phone).entries())dot(c,x,y,dotSize(phone),i,1)
    return {w:book.width/3,h:book.height/3,size:size(phone),url:c.canvas.toDataURL('image/png')}},phone)
    const n=phone?'tall':'wide';writeFileSync(out+'/sheet-'+n+'.png',Buffer.from(o.url.split(',')[1],'base64'));delete o.url;writeFileSync(out+'/sheet-'+n+'.json',JSON.stringify(o));console.log(n,JSON.stringify(o))}
}finally{await b.close();await s.close()}
