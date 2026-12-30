// The pictures of the README, drawn from the film itself: npm run review:site first, then
//   node tools/readme-pictures.mjs            all of them, into docs/pictures
//   node tools/readme-pictures.mjs city mars  only these
// Times are seconds on the released film, as its scrubber counts them. When a scene moves, change
// its time here and in the README.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {releasePage,filmCover} from './previously-film.mjs'
import {hosted} from './ending/hosted.mjs'

const frames={
  city:[1482.6,2000,84],mars:[117.6,1200,80],'navier-stokes':[770.9,1200,80],library:[941.1,1200,80],lean:[1423,1200,80],
  whale:[1691.4,1200,80],snow:[1824.6,1200,80],typing:[338,1200,80],bones:[2034.6,1200,80],windmill:[731.5,1600,80]
}
// The player's own view of a picture being drawn. The picture for sharing links, social.jpg, is painted: see docs/pictures/social.txt.
const drawn=535
const out='docs/pictures/',only=process.argv.slice(2),wanted=name=>!only.length||only.includes(name)
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
const told=(name,{size})=>console.log(name,Math.round(size/1024)+' KB')
try{
  await stills()
  if(wanted('drawn'))await loop()
}finally{await browser.close()}

async function stills(){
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
    const draw=async(t,w,h)=>{
      const png=await page.evaluate(async({t,w,h})=>{
        await window.capture(t,w,h)
        return (window.shown?.()??document.getElementById('screen')).toDataURL('image/png').split(',')[1]
      },{t,w,h})
      if(errors.length)throw Error(errors[0])
      return Buffer.from(png,'base64')
    }
    for(const [name,[t,width,quality]] of Object.entries(frames))if(wanted(name))
      told(name,await sharp(await draw(t,2400,1350)).resize(width).webp({quality,effort:6,smartSubsample:true}).toFile(out+name+'.webp'))
  }finally{await server.close()}
}

async function loop(){
  const site=await hosted(0,fileURLToPath(new URL('../working/overture/site',import.meta.url)))
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}}),steps=75
    await page.goto(site.url+'#t='+drawn)
    await page.waitForFunction(()=>!document.body.classList.contains('loading')&&!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:90000})
    await page.waitForTimeout(1500);await page.keyboard.press('d');await page.waitForSelector('#drawing')
    await page.waitForTimeout(900);await page.mouse.move(5,5)
    const shots=[]
    for(let i=0;i<=steps;i++){
      await page.evaluate(k=>{
        const rail=document.querySelector('#drawing input')
        rail.value=String(Math.round(k*rail.max));rail.dispatchEvent(new Event('input',{bubbles:true}));document.activeElement.blur()
      },.03+.97*i/steps)
      await page.waitForTimeout(120);shots.push(await page.screenshot())
    }
    // Plays twice and stops on the finished picture. At a lower quality the encoder leaves steps in the dark gradient beside the headline.
    const delay=shots.map((_,i)=>i<steps?90:2600)
    told('drawn',await sharp(shots,{join:{animated:true}}).webp({quality:89,effort:6,smartSubsample:true,loop:2,delay}).toFile(out+'drawn.webp'))
  }finally{await site.close()}
}
