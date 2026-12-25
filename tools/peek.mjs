// The small pictures above the scrubber, drawn from the film itself.
//   npm run peek                  every picture
//   npm run peek -- 1572 1760     only the sheets that cover this stretch
// Times are seconds on the released film, as its scrubber counts them.
// docs/releases.md says when to run it.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {releasePage,filmCover} from './previously-film.mjs'
import {choose} from './peek/choose.mjs'

// One sheet covers two minutes. The film is drawn at four times the size of
// a picture, then reduced, so that small lettering becomes an even texture.
const stretch=120,across=8,width=384,height=216,gap=8,quality=45
const list='art/peek/pictures.json',folder='public/peek/'
const name=i=>folder+String(i).padStart(2,'0')+'.avif'
const [from=0,to=Infinity]=process.argv.slice(2).map(Number)
if(!(from>=0&&to>from))throw Error('Give a start and an end in seconds, or nothing for the whole film')

const months=['january','february','march','april','may','june','july','august','september','october','november','december']
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html']},logLevel:'error',
  // The page as it is released, with the rewind at the front.
  plugins:[{name:'film-opening',transformIndexHtml:{order:'pre',handler:html=>filmCover(releasePage(html),months)}}]})
await server.listen()
const args=['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']
if(process.platform==='darwin')args.push('--enable-features=Metal')
const browser=await chromium.launch({channel:'chrome',args})
try{
  const page=await browser.newPage({viewport:{width:4*width,height:4*height}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.status()+' '+r.url())})
  await page.goto(server.resolvedUrls.local[0]+'december.html?capture')
  await page.waitForFunction(()=>window.capture,null,{timeout:120000})
  const {length,cues,joins}=await page.evaluate(async()=>{
    await document.fonts.ready
    const [{descriptions},{withRewind},{listen,extra}]=await Promise.all([import('/src/december/copy.ts'),import('/src/previously/timeline.ts'),import('/src/ending/join.ts')])
    let ending=[]
    listen(lines=>{ending=lines})
    const length=Number(document.getElementById('position').max)
    return {length,joins:extra?length-extra:undefined,cues:[...withRewind(descriptions),...ending].map(c=>c[0])}
  })
  await page.evaluate(({width,height})=>{
    // Claude's film draws itself smaller on a machine that runs late. Hold the
    // clock still, so that a slow drawing never counts as that.
    performance.now=()=>0
    // The ending has canvases of its own.
    const film=()=>window.shown?.()??document.getElementById('screen')
    const canvas=(w,h)=>{
      const c=document.createElement('canvas').getContext('2d',{alpha:false,willReadFrequently:true})
      c.canvas.width=w;c.canvas.height=h;c.imageSmoothingQuality='high'
      return c
    }
    const tiny=canvas(64,36),small=canvas(width,height)
    const reduce=async(t,c)=>{
      await window.capture(t,4*width,4*height)
      const image=await createImageBitmap(film(),{resizeWidth:c.canvas.width,resizeHeight:c.canvas.height,resizeQuality:'high'})
      c.drawImage(image,0,0);image.close()
      return c
    }
    // Enough of a frame to tell one scene from another.
    window.sketch=async times=>{
      const result=[]
      for(const t of times){
        const c=await reduce(t,tiny),{data}=c.getImageData(0,0,64,36)
        let text=''
        for(let i=0;i<data.length;i+=4)text+=String.fromCharCode(data[i],data[i+1],data[i+2])
        result.push(btoa(text))
      }
      return result
    }
    window.print=async t=>(await reduce(t,small)).canvas.toDataURL('image/png').split(',')[1]
    // When the graphics process stops, everything the film has painted once and
    // kept is empty: windows without light, letters gone. A red canvas is kept
    // the same way, and a WebGL canvas hears of the stop.
    const kept=document.createElement('canvas').getContext('2d'),seen=canvas(1,1)
    kept.canvas.width=kept.canvas.height=64;kept.fillStyle='#f00';kept.fillRect(0,0,64,64)
    const ear=document.createElement('canvas');let stopped=false
    ear.addEventListener('webglcontextlost',()=>{stopped=true});ear.getContext('webgl')
    window.whole=()=>{seen.drawImage(kept.canvas,0,0,1,1);return !stopped&&seen.getImageData(0,0,1,1).data[0]>250}
  },{width,height})
  const sketch=async times=>{
    const result=[]
    for(let i=0;i<times.length;i+=40)result.push(...await page.evaluate(t=>window.sketch(t),times.slice(i,i+40)))
    if(errors.length)throw Error(errors[0])
    return result.map(s=>Buffer.from(s,'base64'))
  }

  // The ending draws on canvases of its own. If it isn't there, December's last
  // picture would stand in every one of its places, and nobody would notice.
  if(joins){const [a,b]=await sketch([joins-.1,joins+20]);if(a.equals(b))throw Error('The ending isn’t drawn')}
  const book=existsSync(list)?JSON.parse(readFileSync(list,'utf8')):{sheets:[]}
  const count=Math.ceil(length/stretch),first=Math.floor(from/stretch),last=Math.min(count,Math.ceil(to/stretch))
  mkdirSync(folder,{recursive:true})
  let total=0
  for(let i=first;i<last;i++){
    const began=Date.now(),a=i*stretch,b=Math.min(length,a+stretch)
    const picks=await choose({from:a,to:b,cues,sketch})
    const cells=await Promise.all((await page.evaluate(async times=>{
      const result=[]
      for(const t of times)result.push(await window.print(t))
      return result
    },picks.map(p=>p.shown))).map(async(png,j)=>{
      // Continue each picture past its own edges. The codec blends across
      // the join, and the neighbors would show through as a ragged border.
      const input=await sharp(Buffer.from(png,'base64')).extend({top:gap,bottom:gap,left:gap,right:gap,extendWith:'copy'}).png().toBuffer()
      return {input,left:j%across*(width+2*gap),top:Math.floor(j/across)*(height+2*gap)}
    }))
    if(!await page.evaluate(()=>window.whole()))throw Error('The graphics process stopped while '+name(i)+' was drawn. Parts are missing. Draw it again.')
    const data=await sharp({create:{width:across*(width+2*gap),height:Math.ceil(cells.length/across)*(height+2*gap),channels:3,background:'#091920'}})
      .composite(cells).avif({quality,effort:5}).toBuffer()
    if(errors.length)throw Error(errors[0])
    writeFileSync(name(i),data)
    total+=data.length
    book.sheets[i]={from:picks.map(p=>p.from),shown:picks.map(p=>p.shown)}
    console.log(name(i),a+'–'+b+' s',picks.length,'pictures',(data.length/1024).toFixed(0)+' KB',((Date.now()-began)/1000).toFixed(1)+' s')
  }
  // The length only counts as done once the last stretch has been drawn.
  const sheets=book.sheets.slice(0,count)
  for(let i=0;i<count;i++)sheets[i]??={from:[i*stretch],shown:[i*stretch]}
  for(const old of readdirSync(folder))if(!old.endsWith('.avif')||parseInt(old)>=count)rmSync(folder+old)
  const head={length:last===count?length:book.length??0,across,width,height,gap}
  writeFileSync(list,JSON.stringify(head).slice(0,-1)+',"sheets":[\n'+sheets.map(s=>JSON.stringify(s)).join(',\n')+'\n]}\n')
  const missing=sheets.flatMap((_,i)=>existsSync(name(i))?[]:[name(i)])
  console.log((total/1048576).toFixed(2)+' MB drawn',missing.length?'still to draw: '+missing.join(' '):'all '+count+' sheets are there')
}finally{await browser.close();await server.close()}
