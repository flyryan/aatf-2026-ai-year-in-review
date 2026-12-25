// Memory over the hosted film at its real speed, from the first second to the
// last, in Chrome on Linux: what the system counts for the page's own process
// and for the one that draws (shared pages divided among those who share them).
//   node tools/ending/join/memory.mjs OUT.json 1920x1080 [from]
import {chromium} from 'playwright'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {dirname} from 'node:path'
import {hosted} from '../hosted.mjs'
import {joins,landing} from '../place.mjs'
const [out,size,from='0']=process.argv.slice(2),[w,h]=size.split('x').map(Number)
mkdirSync(dirname(out),{recursive:true})
const site=await hosted(),browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader','--enable-precise-memory-info']})
const page=await browser.newPage({viewport:{width:w,height:h}}),wrong=[]
page.on('pageerror',e=>wrong.push(e.message))
const root=await browser.newBrowserCDPSession(),tab=await page.context().newCDPSession(page)
const pss=pid=>{try{return +readFileSync('/proc/'+pid+'/smaps_rollup','utf8').match(/^Pss:\s+(\d+)/m)[1]/1024}catch{return 0}}
// The card's own memory, for this browser only.
const card=pids=>{try{
  const text=execFileSync('nvidia-smi',['-q','-d','PIDS'],{encoding:'utf8'})
  return [...text.matchAll(/Process ID\s+: (\d+)[\s\S]*?Used GPU Memory\s+: (\d+)/g)].filter(m=>pids.includes(Number(m[1]))).reduce((s,m)=>s+Number(m[2]),0)
}catch{return 0}}
await page.goto(site.url+(Number(from)?'#t='+from:''))
await page.waitForFunction(()=>!document.body.classList.contains('loading')&&!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:120000})
await page.click(Number(from)?'#play':'#start')
const rows=[],length=await page.evaluate(()=>Number(document.getElementById('position').max))
let after=0
for(;;){
  await page.waitForTimeout(4000)
  const {processInfo}=await root.send('SystemInfo.getProcessInfo')
  const [t,state,heap]=await page.evaluate(()=>[+document.getElementById('position').value,document.body.dataset.state,performance.memory.usedJSHeapSize/1048576])
  const pages=Math.max(...processInfo.filter(p=>p.type==='renderer').map(p=>pss(p.id))),draws=processInfo.filter(p=>p.type==='GPU').reduce((s,p)=>s+pss(p.id),0)
  rows.push([t,Math.round(pages),Math.round(draws),Math.round(heap),card(processInfo.filter(p=>p.type==='GPU').map(p=>p.id))])
  if(rows.length%15===0)writeFileSync(out,JSON.stringify({size,length,rows,wrong}))
  // Half a minute on the last picture.
  if(state==='end'&&++after>7)break
}
// What is left when the page has thrown away what it can.
await tab.send('HeapProfiler.collectGarbage');await page.waitForTimeout(2000)
const {processInfo}=await root.send('SystemInfo.getProcessInfo')
const rest=Math.round(Math.max(...processInfo.filter(p=>p.type==='renderer').map(p=>pss(p.id))))
writeFileSync(out,JSON.stringify({size,length,rows,rest,wrong}))
const top=(a,b)=>rows.filter(r=>r[0]>=a&&r[0]<b).reduce((m,r)=>r[1]+r[2]>m[1]+m[2]?r:m,[0,0,0,0,0])
for(const [name,a,b] of [['the film',0,joins-75],['last 75 s of December',joins-75,joins],['landing',joins,joins+landing],['credits',joins+landing,9e9]])console.log(name,JSON.stringify(top(a,b)))
console.log('after the end, tidied',rest,'MB in the page.',wrong.length?JSON.stringify(wrong):'nothing wrong')
await browser.close();await site.close()
