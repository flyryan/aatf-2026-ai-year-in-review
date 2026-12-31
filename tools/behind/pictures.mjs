// Pictures for the behind-the-scenes page, drawn from the film itself, into behind/public/pictures:
//   node tools/behind/pictures.mjs            all of them
//   node tools/behind/pictures.mjs rally …    only these
// Times are seconds on the released film, as its scrubber counts them.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {mkdirSync,readFileSync} from 'node:fs'
import {releasePage,filmCover} from '../previously-film.mjs'

const list=JSON.parse(readFileSync(new URL('../../behind/data/frames.json',import.meta.url),'utf8'))
const out='behind/public/pictures/',only=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
const months=['january','february','march','april','may','june','july','august','september','october','november','december']
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html']},logLevel:'error',
  plugins:[{name:'film-opening',transformIndexHtml:{order:'pre',handler:html=>filmCover(releasePage(html),months)}}]})
await server.listen()
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0]+'december.html?capture')
  await page.waitForFunction(()=>window.capture,null,{timeout:120000})
  await page.evaluate(()=>{performance.now=()=>0;return document.fonts.ready.then(()=>{})})
  for(const [name,t] of Object.entries(list)){
    if(only.length&&!only.includes(name))continue
    const png=await page.evaluate(async t=>{
      await window.capture(t,1920,1080)
      return (window.shown?.()??document.getElementById('screen')).toDataURL('image/png').split(',')[1]
    },t)
    if(errors.length)throw Error(errors[0])
    const {size}=await sharp(Buffer.from(png,'base64')).resize(1280).webp({quality:80,effort:6,smartSubsample:true}).toFile(out+name+'.webp')
    console.log(name,t,Math.round(size/1024)+' KB')
  }
}finally{await browser.close();await server.close()}
