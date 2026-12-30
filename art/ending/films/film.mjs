// The pictures of "Look around" that show the film as it is, drawn from the film
// itself. Run it again when one of these scenes has changed:
//   node --experimental-strip-types art/ending/films/film.mjs                         all of them
//   node --experimental-strip-types art/ending/films/film.mjs windmill-3 pencil-3     some of them
//   node --experimental-strip-types art/ending/films/film.mjs look 1290:1302:1 OUT.jpg [WxH]   a sheet, to find a second
// All other pictures come from the project's history, see pictures.sh.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {releasePage,filmCover} from '../../../tools/previously-film.mjs'
// Seconds on the clock of the film as people see it, with the look back at 2025.
export const film={'swirl-3':61.5,'firstcut-2':110,'windmill-3':1297.6,'butterfly-4':215,'butterfly-5':226,'typing-4':334.5,
  'pool-4':772.75,'pool-5':778,'dial-3':1390,'proved-3':1439.1,'proved-4':1440.25,'pencil-3':1648.7}
const args=process.argv.slice(2),look=args[0]==='look',[w,h]=(look&&args[3]||'1920x1080').split('x').map(Number)
const wanted=look?args[1].split(',').flatMap(s=>{const [a,b,step=1]=s.split(':').map(Number);return b===undefined?[a]:Array.from({length:Math.floor((b-a)/step+1.001)},(_,i)=>a+i*step)}):args.length?args:Object.keys(film)
if(!look)for(const name of wanted)if(!(name in film))throw Error(name+' is none of these pictures')
const months=['january','february','march','april','may','june','july','august','september','october','november','december']
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html']},logLevel:'error',
  plugins:[{name:'film-opening',transformIndexHtml:{order:'pre',handler:html=>filmCover(releasePage(html),months)}}]})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',e=>console.log('error',e.message))
  await page.goto(server.resolvedUrls.local[0]+'december.html?capture')
  await page.waitForFunction(()=>window.capture,null,{timeout:120000})
  await page.evaluate(async()=>{await document.fonts.ready;performance.now=()=>0})
  const shot=async t=>Buffer.from(await page.evaluate(async({t,w,h})=>{
    await window.capture(t,w,h)
    const c=document.createElement('canvas').getContext('2d',{alpha:false});c.canvas.width=w;c.canvas.height=h
    c.drawImage(document.getElementById('screen'),0,0,w,h);return c.canvas.toDataURL('image/png').split(',')[1]
  },{t,w,h}),'base64')
  if(look){
    const cell=w>h?400:200,tall=Math.round(cell*h/w),cols=w>h?5:9,tiles=[]
    for(const t of wanted)tiles.push(await sharp(await sharp(await shot(t)).resize(cell,tall).toBuffer()).composite([{input:Buffer.from(`<svg width="${cell}" height="${tall}"><text x="5" y="${tall-6}" font-family="monospace" font-size="14" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${+t.toFixed(2)} = ${Math.floor(t/60)}:${(t%60).toFixed(1).padStart(4,'0')}</text></svg>`)}]).toBuffer())
    await sharp({create:{width:cols*(cell+4)-4,height:Math.ceil(tiles.length/cols)*(tall+4)-4,channels:3,background:'#444'}}).composite(tiles.map((input,i)=>({input,left:i%cols*(cell+4),top:Math.floor(i/cols)*(tall+4)}))).jpeg({quality:82}).toFile(args[2])
  }else for(const name of wanted){
    await sharp(await shot(film[name])).resize(1280,720).webp({quality:78,effort:6}).toFile('public/ending/films/'+name+'.webp')
    console.log(name,film[name])
  }
}finally{await browser.close();await server.close()}
