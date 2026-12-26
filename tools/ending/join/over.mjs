// The film goes over from the page of the landing into the credits. Its last picture there
// and the first one of `open` show the same page, so the change from one to the other may be
// no larger than between any two pictures around it: wide, upright and in a window that is
// almost square, opened in that shape or turned to it three seconds before.
//   node tools/ending/join/over.mjs OUT [1080x1920 1920x1080-1080x1920 …]
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {hosted} from '../hosted.mjs'
import {joins,landing} from '../place.mjs'
const [out,...asked]=process.argv.slice(2),over=joins+landing,wrong=[]
const cases=asked.length?asked:['1920x1080','1080x1920','1005x1000','1920x1080-1080x1920','1080x1920-1920x1080','1300x1000-1005x1000']
mkdirSync(out,{recursive:true})
const site=await hosted(),browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
// Runs in the page before the film does. It keeps every picture around that second small,
// and the two on either side of it as they are.
function watch(over){
  const ask=window.requestAnimationFrame.bind(window),small=document.createElement('canvas'),pen=small.getContext('2d',{willReadFrequently:true}),seen=window.seen=[]
  const look=()=>{
    const t=Number(document.getElementById('position')?.value);if(!(Math.abs(t-over)<.5)||document.body.dataset.state!=='playing')return
    const c=[...document.querySelectorAll('#theater canvas')].filter(c=>c.offsetParent).at(-1),last=seen.at(-1)
    if(!c||last?.t===t&&last.on===c.id)return
    small.width=160;small.height=Math.round(160*c.height/c.width);pen.imageSmoothingQuality='high';pen.drawImage(c,0,0,small.width,small.height)
    const old=window.whole;if(c.id==='landing'||!old?.after){const k=document.createElement('canvas');k.width=c.width;k.height=c.height;k.getContext('2d').drawImage(c,0,0);window.whole=c.id==='landing'?{before:k}:{...old,after:k}}
    seen.push({t,on:c.id,size:innerWidth+'x'+innerHeight,data:pen.getImageData(0,0,small.width,small.height).data})
  }
  window.requestAnimationFrame=f=>ask(now=>{f(now);look()})
}
for(const name of cases){
  const [last,first=last]=name.split('-').reverse(),[from,to]=[first,last].map(s=>{const [width,height]=s.split('x').map(Number);return {width,height}})
  const page=await browser.newPage({viewport:from}),fault=text=>{wrong.push(name+': '+text)}
  page.on('pageerror',e=>fault(e.message));page.on('console',m=>{if(m.type()==='error')fault(m.text().slice(0,200))})
  await page.addInitScript(watch,over)
  const passes=(t,timeout)=>page.waitForFunction(t=>Number(document.getElementById('position').value)>=t,t,{timeout,polling:20})
  try{
    await page.goto(site.url+'#t='+(over-(first===last?6:9)))
    await page.waitForFunction(()=>document.body.dataset.state==='paused'&&!document.getElementById('screen').hasAttribute('aria-busy'),null,{timeout:120000})
    await page.keyboard.press('k')
    if(first!==last){await passes(over-3,60000);await page.setViewportSize(to)}
    await passes(over+.5,120000)
    const {pairs,sizes,both}=await page.evaluate(over=>{
      const apart=(a,b)=>{let sum=0;for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i]);return sum/a.length*4/3}
      const pairs=seen.slice(1).map((f,i)=>({a:seen[i].t-over,b:f.t-over,over:seen[i].on!==f.on,by:f.data.length===seen[i].data.length?apart(seen[i].data,f.data):255}))
      return {pairs,sizes:[...new Set(seen.map(f=>f.size))],both:[window.whole.before,window.whole.after].map(c=>c.toDataURL('image/jpeg',.9))}
    },over)
    const here=pairs.find(p=>p.over);if(pairs.filter(p=>p.over).length!==1)throw Error('the credits did not follow the landing')
    const beside=pairs.filter(p=>!p.over).map(p=>p.by/Math.max(1,(p.b-p.a)*60)),by=here.by/Math.max(1,(here.b-here.a)*60),most=Math.max(...beside)
    const files=both.map(d=>Buffer.from(d.split(',')[1],'base64'));for(const [i,f] of files.entries())await sharp(f).resize({height:540}).toFile(out+'/'+name+(i?'-open':'-landing')+'.jpg')
    writeFileSync(out+'/'+name+'.json',JSON.stringify(pairs))
    console.log(name+': '+pairs.length+' pictures, the credits come between '+here.a.toFixed(3)+' and '+here.b.toFixed(3)+' s, changed by '+by.toFixed(2)+' of 255 a picture, the others by '+Math.min(...beside).toFixed(2)+' to '+most.toFixed(2))
    if(sizes.length!==1||sizes[0]!==last)fault('was seen in '+sizes)
    if(by>most*1.5+.5)fault('the picture jumps by '+by.toFixed(1)+' of 255')
  }catch(e){fault(e.message.split('\n')[0])}
  await page.close()
}
console.log(wrong.length?'WRONG '+JSON.stringify([...new Set(wrong)]):'nothing wrong')
await browser.close();await site.close()
process.exitCode=wrong.length?1:0
