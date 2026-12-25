// What a screen reader hears during the landing and the credits. Every part says
// it for itself, in its own seconds. The film needs the words before the parts
// are built, so this writes them down.
//   node tools/ending/says.mjs
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import {says as landing} from '../../src/ending/landing/times.ts'
const file='src/ending/says.json'
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:640,height:360}})
  await page.goto(server.resolvedUrls.local[0]+'ending.html?capture&size=640x360')
  await page.waitForFunction(()=>window.capture&&window.film,null,{timeout:300000})
  const all=await page.evaluate(async()=>{
    await window.film.everything()
    return window.film.credits.places.map(p=>[p.id,p.station.says])
  })
  const lines=[['landing',landing],...all].map(([id,said])=>{
    if(!said?.length)throw Error(id+' says nothing')
    said.forEach(([t],i)=>{if(!(t>=(i?said[i-1][0]:-2)))throw Error(id+': '+t+' is out of order')})
    return JSON.stringify(id)+':[\n'+said.map(s=>JSON.stringify(s)).join(',\n')+'\n]'
  })
  writeFileSync(file,'{'+lines.join(',')+'}\n')
  console.log(all.map(([id,said])=>id+' '+said.length).join(', '))
}finally{await browser.close();await server.close()}
