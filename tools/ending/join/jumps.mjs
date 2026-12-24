// Cold jumps into the ending on the hosted page, one new visitor each.
//   node tools/ending/join/jumps.mjs OUT 1280x720 1870 1888.5 ...
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {hosted} from '../hosted.mjs'
const [out,size,...times]=process.argv.slice(2),[w,h]=size.split('x').map(Number)
mkdirSync(out,{recursive:true})
const site=await hosted(),browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
let bad=0
for(const t of times.map(Number)){
  const page=await browser.newPage({viewport:{width:w,height:h},...(w<600?{hasTouch:true,isMobile:true,deviceScaleFactor:2}:{})})
  const wrong=[],asked=[]
  page.on('pageerror',e=>wrong.push(e.message));page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&!/GPU stall/.test(m.text()))wrong.push(m.text().slice(0,300))})
  page.on('response',r=>{asked.push(new URL(r.url()).pathname);if(r.status()>=400)wrong.push(r.status()+' '+r.url())})
  const a=Date.now()
  await page.goto(site.url+'#t='+t)
  await page.waitForFunction(()=>document.body.dataset.state!=='poster'&&!document.querySelector('#screen').hasAttribute('aria-busy')&&!document.body.classList.contains('loading'),null,{timeout:120000})
  const ready=Date.now()-a
  await page.waitForTimeout(900)
  await page.screenshot({path:out+'/'+t+'.jpg',type:'jpeg',quality:86})
  const is=await page.evaluate(()=>({state:document.body.dataset.state,canvas:[...document.querySelectorAll('#theater canvas')].filter(c=>!c.hidden&&c.offsetParent).map(c=>c.id+' '+c.width+'x'+c.height).join(', '),
    says:document.getElementById('caption').textContent.slice(0,90),clock:document.getElementById('elapsed').textContent}))
  console.log(t,'stands after',ready+' ms',is.state,'|',is.canvas,'|',is.clock,'|',is.says,'| ending files',asked.filter(p=>/\/ending[/-]/.test(p)).length,wrong.length?'WRONG '+JSON.stringify(wrong.slice(0,4)):'')
  bad+=wrong.length
  await page.close()
}
await browser.close();await site.close()
process.exitCode=bad?1:0
