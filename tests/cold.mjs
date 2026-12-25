// Open the film cold at one moment, as a link or a jump on the site does, and ask
// whether every picture in that first frame was there. A scene that forgets to name
// a picture in its scene(...) list draws it empty here, and nowhere else.
//   node tests/cold.mjs                 the scenes that borrow the desk, the studio and his arm
//   node tests/cold.mjs 744 95:130:5    these seconds of the released film
//   node tests/cold.mjs --all           the whole film, every 4 seconds
//   node tests/cold.mjs --url https://… the same on a staged site
import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const root=fileURLToPath(new URL('..',import.meta.url))
// The prologue's desk, the cover, the opening, January, February, April's press, May's
// and June's desk, September's Navier-Stokes desk, October's reader and the landing.
const borrowed='0,20:32:2,33:84:3,85:137:4,150:290:7,297:520:9,676:760:3,1140:1180:4,1400:1560:8'
// The film goes black before “36 days later…”.
const dark=t=>t>1346.3&&t<1351
const months=['january','february','march','april','may','june','july','august','september','october','november','december']

export const spread=(list,end=Infinity)=>list.split(',').flatMap(part=>{
  const [a,b,step=4]=part.split(':').map(Number)
  return b===undefined?[a]:Array.from({length:Math.floor((b-a)/step+1e-6)+1},(_,i)=>+(a+i*step).toFixed(3))
}).filter(t=>t<=end)

// Runs in the page before the film does.
function watch(){
  const seen=new Set()
  window.missing=seen
  const look=image=>{
    if(!image)return
    const empty=image instanceof HTMLImageElement?!image.complete||!image.naturalWidth:
      image instanceof HTMLVideoElement?false:image.width===0||image.height===0
    if(!empty)return
    const where=(new Error().stack||'').split('\n').slice(3,8).map(l=>l.trim().replace(/^at /,'').replace(/https?:\/\/[^/]+/,'').replace(/\?[^:)]*/,'')).join(' < ')
    seen.add((image.currentSrc||image.src||image.constructor.name+' without a file').split('/').slice(-2).join('/')+' in '+where)
  }
  for(const type of [CanvasRenderingContext2D,window.OffscreenCanvasRenderingContext2D].filter(Boolean))
    for(const name of ['drawImage','createPattern']){
      const real=type.prototype[name]
      type.prototype[name]=function(image,...rest){look(image);return real.call(this,image,...rest)}
    }
}

export async function cold(times,{url,size=[960,540],lanes=4}={}){
  let server,address=url
  if(!url){
    process.env.FILM_ENDS??='december'
    const {createServer}=await import('vite')
    const {releasePage,filmCover}=await import(pathToFileURL(root+'tools/previously-film.mjs').href)
    server=await createServer({root,server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html']},logLevel:'error',
      plugins:[{name:'film-opening',transformIndexHtml:{order:'pre',handler:html=>filmCover(releasePage(html),months)
        // With this line the page loads scene by scene, like the site.
        .replace('</head>','  <meta name="film-audio" content="./december/review.m4a">\n</head>')}}]})
    await server.listen()
    address=server.resolvedUrls.local[0]+'december.html'
  }
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
  const found=[]
  try{
    const visit=async t=>{
      const context=await browser.newContext({viewport:{width:size[0],height:size[1]}}),page=await context.newPage(),faults=[]
      page.on('pageerror',e=>faults.push(e.message))
      page.on('console',m=>{if(/Skipped a frame/.test(m.text()))faults.push(m.text().slice(0,300))})
      await page.addInitScript(watch)
      try{
        await page.goto(address+'#t='+t)
        await page.waitForFunction(()=>!document.body.classList.contains('loading')&&!document.querySelector('#screen').hasAttribute('aria-busy')
          &&!document.querySelector('#start').disabled,null,{timeout:180000})
        faults.push(...await page.evaluate(()=>[...window.missing]))
        if(await page.evaluate(()=>{
          const s=document.querySelector('#screen'),c=new OffscreenCanvas(48,27).getContext('2d');c.drawImage(s,0,0,48,27)
          return c.getImageData(0,0,48,27).data.every((v,i)=>i%4===3||v<3)
        })&&!dark(t))faults.push('a black picture')
      }catch(e){faults.push('did not open: '+e.message.split('\n')[0])}
      await context.close()
      if(faults.length)found.push({t,faults:[...new Set(faults)]})
    }
    await visit(times[0])
    const queue=times.slice(1)
    await Promise.all(Array.from({length:lanes},async()=>{while(queue.length)await visit(queue.shift())}))
  }finally{await browser.close();await server?.close()}
  return found.sort((a,b)=>a.t-b.t)
}

if(process.env.NODE_TEST_CONTEXT)test('a jump into a scene finds every picture there, also the ones it borrows',{timeout:600000},async()=>{
  // Once in each: the prologue's desk, the opening, January's print and newsroom,
  // February's desk and drawer, April, May, June, September and October. And August's
  // coast, October's folder and the Riemann observatory, which had gaps of their own.
  const found=await cold([24,33,46,58,85,97,126,139,146,158,232,300,410,614,744,752,1158,1160,1371])
  assert.deepEqual(found.map(({t,faults})=>t+': '+faults.join(' | ')),[])
})
else if(process.argv[1]===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2),at=args.indexOf('--url'),url=at<0?undefined:args.splice(at,2)[1]
  const all=args.includes('--all'),list=args.filter(a=>a!=='--all').join(',')
  const times=spread(all?'0:1568:4':list||borrowed),found=await cold(times,{url})
  for(const {t,faults} of found)console.log(t,faults.join('\n     '))
  console.log(times.length+' cold visits, '+found.length+' with something missing')
  assert.equal(found.length,0)
}
