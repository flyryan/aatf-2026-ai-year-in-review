// Stills of the guest film, straight from the live renderer.
// node tools/opus/frames.mjs out.jpg [--size 1280x720] [--cols 4] [--low] [--beats] 0 1.5 3.2 ...
import {createServer} from 'vite'
import {chromium} from 'playwright'
import sharp from 'sharp'
const args=process.argv.slice(2),take=(name,fallback)=>{
  const i=args.indexOf('--'+name);if(i<0)return fallback
  const v=args[i+1];args.splice(i,2);return v
}
const flag=name=>{const i=args.indexOf('--'+name);if(i<0)return false;args.splice(i,1);return true}
const [w,h]=take('size','1280x720').split('x').map(Number),cols=Number(take('cols','3')),tile=Number(take('tile','640'))
const view=take('view','')
const low=flag('low'),beats=flag('beats'),out=args.shift(),times=args.map(Number).map(v=>beats?v*.4:v)
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html']},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-features=Metal']})
try{
  const page=await browser.newPage({viewport:{width:w,height:h}})
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,1800))})
  page.on('pageerror',e=>console.log('PAGE',e.message))
  await page.route('**/stage.html*',r=>r.fulfill({contentType:'text/html',body:'<link rel="stylesheet" href="/src/december/december.css"><canvas id="screen"></canvas>'}))
  await page.goto(server.resolvedUrls.local[0]+'stage.html?capture')
  await page.evaluate(async({w,h})=>{
    const {Opus}=await import('/src/opus/film.ts')
    const {load}=await import('/src/opus/art.ts')
    const canvas=document.getElementById('screen')
    window.film=new Opus(canvas,await load());window.film.resize(w,h)
  },{w,h})
  if(view)await page.evaluate(async v=>{const T=await import('/node_modules/.vite/deps/three.js').catch(()=>null);window.V=(x,y,z)=>new T.Vector3(x,y,z);const o=(0,eval)('('+v+')');window.film.view=o.view;window.film.frame=o.frame},view)
  const shots=[]
  for(const t of times){
    const [url,ms]=await page.evaluate(({t,low})=>{
      const a=performance.now();window.film.frameAt(t,low)
      const c=document.getElementById('screen');const url=c.toDataURL('image/jpeg',.94);return [url,performance.now()-a]
    },{t,low})
    shots.push({t,ms,image:Buffer.from(url.split(',')[1],'base64')})
  }
  const W=times.length===1?w:tile,H=Math.round(W*h/w),n=Math.min(cols,shots.length)
  const layers=await Promise.all(shots.map(async(s,i)=>({left:(i%n)*W,top:Math.floor(i/n)*H,input:await sharp(s.image).resize(W,H).composite([{gravity:'northeast',
    input:Buffer.from(`<svg width="150" height="20"><rect width="150" height="20" fill="#000a"/><text x="6" y="15" font-family="Menlo" font-size="13" fill="#fff">${s.t.toFixed(2)}s b${(s.t/.4).toFixed(1)}</text></svg>`)}]).toBuffer()})))
  await sharp({create:{width:W*n,height:H*Math.ceil(shots.length/n),channels:3,background:'#000'}}).composite(layers).jpeg({quality:90}).toFile(out)
  console.log(out,'ms',shots.map(s=>Math.round(s.ms)).join(' '))
}finally{await browser.close();await server.close()}
