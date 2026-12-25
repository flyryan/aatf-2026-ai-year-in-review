// Pictures of the ending, on a graphics card:
//   node tools/ending/shoot.mjs --only snow --at 0:32:4 --size 1280x720 --out working/ending/build/LANE/wide
// --only STATION  one station with its own clock. Without it: the whole ending.
// --credits       times on the clock of the credits (only without --only)
// --in STATION    times on this station's clock, but in the whole ending: --in swirl --at -2:2:.2
//                 shows how it takes over from the one before
// --at            a list 1,2.5,8 or from:to:step, and both together 1,4:6:.2
// --size          1280x720 for wide, 590x1280 for an upright phone
// --out FOLDER    numbered JPEGs and sheet.jpg, a contact sheet
// --columns N     of the contact sheet, --cell N how wide its pictures are
// --light         the coarser floor and air of a machine that can't keep up
// --low           the version for reduced motion   --sheet  only the contact sheet
// --webkit        what Safari shows, played like in the page. On the Mac only, short:
//   node tools/ending/shoot.mjs --webkit --credits --at 10,30 --out …
// --against DIR   the same pictures were taken in DIR before: how far off is each?
// Fails if the page warns or complains about anything.
import {createServer} from 'vite'
import {chromium,webkit} from 'playwright'
import sharp from 'sharp'
import {mkdirSync,writeFileSync,rmSync,readdirSync,existsSync} from 'node:fs'
import {start,begins} from './place.mjs'
const args=process.argv.slice(2),has=n=>args.includes('--'+n),get=(n,d)=>has(n)?args[args.indexOf('--'+n)+1]:d
const only=get('only'),out=get('out','working/ending/build/shots'),[w,h]=get('size','1280x720').split('x').map(Number)
const times=get('at','0').split(',').flatMap(s=>{
  const [a,b,step=1]=s.split(':').map(Number)
  if(b===undefined)return [a]
  return Array.from({length:Math.floor((b-a)/step+1.0001)},(_,i)=>+(a+i*step).toFixed(3))
})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const flags=['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']
if(process.platform==='darwin')flags.push('--enable-features=Metal')
const safari=has('webkit'),browser=safari?await webkit.launch():await chromium.launch({channel:'chrome',args:flags})
try{
  const page=await browser.newPage({viewport:{width:Math.min(w,1600),height:Math.min(h,1400)}}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  // Any warning or error of the page fails the run, after the pictures are
  // written. Only Chrome's own remark that reading a picture back is slow is ours.
  const heard=new Map()
  page.on('console',m=>{
    if(m.type()!=='error'&&m.type()!=='warning'||/GPU stall due to ReadPixels/.test(m.text()))return
    const text='['+m.type()+'] '+m.text().replace(/0x[0-9a-f]{8,}/g,'').slice(0,1800);heard.set(text,(heard.get(text)??0)+1)
    if(heard.get(text)===1)console.log(text)
  })
  // Chrome does not say who sent an empty picture to the card. This does.
  if(!safari)await page.addInitScript(()=>{
    Error.stackTraceLimit=60
    const p=WebGL2RenderingContext.prototype,where=()=>Error().stack.split('\n').slice(3).filter(x=>!x.includes('/.vite')).slice(0,8).map(x=>x.trim().replace(/https?:\/\/[^/]+/,'').replace(/\?[^:)]*/,'')).join('\n    ')
    for(const name of ['texImage2D','texSubImage2D','texStorage2D','renderbufferStorage','renderbufferStorageMultisample']){
      const old=p[name]
      p[name]=function(...a){
        const s=a.at(-1),two=name==='texStorage2D'||name.startsWith('render')?a.slice(-2):name==='texImage2D'&&a.length>=9?a.slice(3,5):s&&typeof s==='object'&&'width' in s?[s.width,s.height]:[1,1]
        if(!(two[0]>0&&two[1]>0))console.error('Empty picture: '+name+' '+two.join('x')+', station '+(this.canvas.dataset?.station??'none yet')+', '+(s?.constructor?.name)+'\n    '+where())
        return old.apply(this,a)
      }
    }
  })
  const query=(only?'only='+only+'&':'')+(safari?'':'capture&')+'size='+w+'x'+h
  await page.goto(server.resolvedUrls.local[0]+'ending.html?'+query)
  await page.waitForFunction(()=>window.film??window.capture,null,{timeout:300000})
  // Safari has too little room here for everything at once. So each moment is
  // built when it is asked for, as after a jump.
  if(safari)await page.evaluate(({w,h,only,start})=>{
    window.requestAnimationFrame=()=>0
    const f=window.film,from=only?0:start
    window.capture=async(t,w,h,low)=>{
      f.resize(w,h)
      if(only)await f.credits.ready(0);else{
        f.last=from+t
        for(const since=performance.now();!f.there();await new Promise(go=>setTimeout(go,20))){void f.hurry();if(performance.now()-since>40000)throw Error(t+': not ready')}
      }
      f.frameAt(from+t,low)
    }
  },{w,h,only,start})
  else await page.waitForFunction(()=>window.capture)
  if(has('light'))await page.evaluate(()=>{const c=window.film.reel??window.film.credits;c.lighter()})
  const add=only?0:get('in')?begins(get('in')):has('credits')?await page.evaluate(()=>window.credits):0
  rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true})
  const tiles=[],began=Date.now(),before=get('against'),far=[]
  for(const [i,t] of times.entries()){
    const data=await page.evaluate(async({t,w,h,low})=>{
      await window.capture(t,w,h,low)
      const blob=await new Promise(go=>window.shown().toBlob(go,'image/png'))
      const a=new Uint8Array(await blob.arrayBuffer());let s=''
      for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768))
      return btoa(s)
    },{t:t+add,w,h,low:has('low')})
    if(errors.length)throw Error(errors[0])
    const image=Buffer.from(data,'base64'),name=String(i).padStart(3,'0')+'-'+t+'.jpg'
    if(!has('sheet'))writeFileSync(out+'/'+name,await sharp(image).jpeg({quality:92}).toBuffer())
    tiles.push({t,image})
    if(before&&existsSync(before+'/'+name)){
      const [a,b]=await Promise.all([image,before+'/'+name].map(x=>sharp(x).removeAlpha().resize(320,320,{fit:'fill'}).raw().toBuffer()))
      let d=0;for(let k=0;k<a.length;k++)d+=Math.abs(a[k]-b[k]);far.push([t,d/a.length])
    }
  }
  const wide=w>h,cell=Number(get('cell',wide?640:300)),n=Math.min(tiles.length,Number(get('columns',wide?4:8))),tall=Math.round(cell*h/w),gap=6
  const cells=await Promise.all(tiles.map(async({t,image},i)=>({
    input:await sharp(await sharp(image).resize(cell,tall).toBuffer()).composite([{input:Buffer.from(`<svg width="${cell}" height="${tall}"><text x="8" y="22" font-family="monospace" font-size="17" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${t}</text></svg>`)}]).toBuffer(),
    left:i%n*(cell+gap),top:Math.floor(i/n)*(tall+gap)})))
  await sharp({create:{width:n*(cell+gap)-gap,height:Math.ceil(cells.length/n)*(tall+gap)-gap,channels:3,background:'#222'}}).composite(cells).jpeg({quality:86}).toFile(out+'/sheet.jpg')
  console.log(tiles.length+' pictures in '+out+', '+((Date.now()-began)/tiles.length).toFixed(0)+' ms each')
  if(far.length)console.log('Off by, of 255: '+far.map(([t,d])=>t+': '+d.toFixed(1)).join(', '))
  if(heard.size){console.log('FAILED: '+[...heard.values()].reduce((a,b)=>a+b)+' warnings or errors of the page, '+heard.size+' kinds, see above');process.exitCode=1}
}finally{await browser.close();await server.close()}
