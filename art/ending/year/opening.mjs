// The opening's swirl at full size, to compare the one of `year` with it.
//   node --experimental-strip-types art/ending/year/opening.mjs <t> <t> ...
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
import {releasePage,filmCover} from '../../../tools/previously-film.mjs'
const months=['january','february','march','april','may','june','july','august','september','october','november','december']
const out='working/ending/build/names/opening/';mkdirSync(out,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html']},logLevel:'error',
  plugins:[{name:'film-opening',transformIndexHtml:{order:'pre',handler:html=>filmCover(releasePage(html),months)}}]})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  await page.goto(server.resolvedUrls.local[0]+'december.html?capture')
  await page.waitForFunction(()=>window.capture,null,{timeout:120000})
  for(const t of process.argv.slice(2).map(Number)){
    const data=await page.evaluate(async t=>{await document.fonts.ready;await window.capture(t,1280,720);return document.getElementById('screen').toDataURL('image/jpeg',.9).split(',')[1]},t)
    writeFileSync(out+t+'.jpg',Buffer.from(data,'base64'))
  }
}finally{await browser.close();await server.close()}
