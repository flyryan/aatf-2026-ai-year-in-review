// The end screen of the hosted page in many sizes, and whether anything in it
// lies over something else.   node tools/ending/join/end.mjs OUT [390x844 …]
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {hosted} from '../hosted.mjs'
const [out,...asked]=process.argv.slice(2),sizes=asked.length?asked:['1280x720','1920x1080','2560x1080','950x550','1024x576','1180x820','820x1180','1080x1080','390x844','430x932','360x640','320x568','844x390','740x360','667x375','568x320']
mkdirSync(out,{recursive:true})
const site=await hosted(),browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']}),wrong=[]
for(const size of sizes){
  const [width,height]=size.split('x').map(Number),page=await browser.newPage({viewport:{width,height},...(Math.min(width,height)<500?{hasTouch:true,isMobile:true,deviceScaleFactor:2}:{})})
  page.on('pageerror',e=>wrong.push(size+' '+e.message))
  await page.goto(site.url+'#t=9999');await page.waitForFunction(()=>document.body.dataset.state!=='loading'&&!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:120000})
  await page.evaluate(()=>{const p=document.querySelector('#position');p.value=p.max;p.dispatchEvent(new Event('input'))})
  await page.waitForFunction(()=>document.body.dataset.state==='end'&&!document.querySelector('#screen').hasAttribute('aria-busy')&&!document.querySelector('#after').hidden,null,{timeout:120000})
  await page.waitForTimeout(1500);await page.screenshot({path:out+'/'+size+'.jpg',type:'jpeg',quality:85})
  const bad=await page.evaluate(()=>{
    const all=[...document.querySelectorAll('#after a,#after button,#bar button,#bar output,#elapsed,#modes button,#position')].map(e=>[e.textContent.trim().slice(0,18)||e.id,e.getBoundingClientRect()]).filter(([,b])=>b.width&&b.height),bad=[]
    all.forEach(([a,r],i)=>{
      if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)bad.push(a+' is cut off')
      for(const [b,s] of all.slice(i+1))if(Math.min(r.right,s.right)-Math.max(r.left,s.left)>1&&Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>1)bad.push(a+' over '+b)
    })
    return [document.querySelector('#after').className||'in the picture',bad]
  })
  console.log(size,bad[0],bad[1].join(' | ')||'free');if(bad[1].length)wrong.push(size)
  await page.close()
}
console.log(wrong.length?'WRONG '+wrong.join(', '):'nothing wrong');process.exitCode=wrong.length?1:0
await browser.close();await site.close()
