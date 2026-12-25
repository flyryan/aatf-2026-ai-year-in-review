// Every second of the film as one picture, drawn from the film itself.
//   node --experimental-strip-types art/ending/year/film.mjs [from] [to]
// Goes to working/ending/build/names/film/. Then run windows.mjs.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {releasePage,filmCover} from '../../../tools/previously-film.mjs'
const [from=0,to=Infinity]=process.argv.slice(2).map(Number),width=384,height=216
const folder='working/ending/build/names/film/',name=i=>folder+String(i).padStart(4,'0')+'.jpg'
mkdirSync(folder,{recursive:true})
const months=['january','february','march','april','may','june','july','august','september','october','november','december']
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html']},logLevel:'error',
  plugins:[{name:'film-opening',transformIndexHtml:{order:'pre',handler:html=>filmCover(releasePage(html),months)}}]})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:4*width,height:4*height}})
  page.on('pageerror',e=>console.log('error',e.message))
  await page.goto(server.resolvedUrls.local[0]+'december.html?capture')
  await page.waitForFunction(()=>window.capture,null,{timeout:120000})
  const length=await page.evaluate(async()=>{await document.fonts.ready;performance.now=()=>0;return Number(document.getElementById('position').max)})
  const began=Date.now()
  for(let i=from;i<Math.min(to,Math.floor(length));i++){
    if(existsSync(name(i)))continue
    const data=await page.evaluate(async({t,width,height})=>{
      await window.capture(t,4*width,4*height)
      const image=await createImageBitmap(document.getElementById('screen'),{resizeWidth:width,resizeHeight:height,resizeQuality:'high'})
      const c=document.createElement('canvas').getContext('2d',{alpha:false})
      c.canvas.width=width;c.canvas.height=height;c.drawImage(image,0,0);image.close()
      return c.canvas.toDataURL('image/jpeg',.95).split(',')[1]
    },{t:i+.5,width,height})
    writeFileSync(name(i),Buffer.from(data,'base64'))
    if(i%100===0)console.log(i,((Date.now()-began)/1000).toFixed(0)+' s')
  }
  console.log('done')
}finally{await browser.close();await server.close()}
