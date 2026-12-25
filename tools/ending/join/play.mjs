// Plays the hosted page from a time to the end, as a visitor would, and writes
// down when each file was asked for, every wait and every late picture.
//   node tools/ending/join/play.mjs OUT 1280x720 1783 [seconds]     from 0: the whole film
//   STILL=1 is a visitor whose device asks for less motion. RATE=30 a screen that
//   shows 30 pictures a second, SLOW=4 a processor that is four times slower.
// Once it plays, picture and sound never stand still: that is a fault, however short.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {hosted} from '../hosted.mjs'
const [out,size,from,long='400']=process.argv.slice(2),[w,h]=size.split('x').map(Number)
mkdirSync(out,{recursive:true})
const site=await hosted(),browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:w,height:h},...(w<600?{hasTouch:true,isMobile:true,deviceScaleFactor:2}:{}),...process.env.STILL?{reducedMotion:'reduce'}:{}}),wrong=[],rate=Number(process.env.RATE??60)
page.on('pageerror',e=>wrong.push(e.message));page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&!/GPU stall/.test(m.text()))wrong.push(m.text().slice(0,300))})
page.on('response',r=>{if(r.status()>=400)wrong.push(r.status()+' '+r.url())})
await page.addInitScript(rate=>{
  const log=window.seen={waits:[],late:[],asked:[],mute:[],gaps:[],began:false,said:''}
  if(rate<60){
    // Every second picture is left out, as in a phone's power saving mode.
    const real=requestAnimationFrame.bind(window),drop=Math.round(60/rate);let n=0,id=0,due=new Map
    const turn=now=>{real(turn);if(++n%drop)return;const all=due;due=new Map;for(const f of all.values())f(now)}
    real(turn);window.requestAnimationFrame=f=>{due.set(++id,f);return id};window.cancelAnimationFrame=i=>{due.delete(i)}
  }
  const Own=window.Audio;let track,was=0,since=0,stood=0,note
  window.Audio=class extends Own{constructor(...a){super(...a);track=this}}
  document.addEventListener('loadstart',e=>{if(e.target.id==='soundtrack')track=e.target},true)
  new PerformanceObserver(l=>{for(const e of l.getEntries())log.asked.push([+(document.getElementById('position')?.value??0),new URL(e.name).pathname.replace(/^\/film\/\w{64}\//,''),e.transferSize,Math.round(e.duration)])}).observe({type:'resource',buffered:true})
  let last=0
  const tick=now=>{
    const s=document.body?.dataset.state,at=+(document.getElementById('position')?.value??0)
    // Also the last picture before a pause or before the end.
    if(last){log.gaps.push([at,Math.round(now-last)]);if(now-last>2100/rate)log.late.push([at,Math.round(now-last)])}
    last=s==='playing'?now:0
    // How long the sound has stood at one place. One long picture alone says nothing
    // about it: another one has to see it still there. Written down while it stands,
    // because it may never come back. One that never starts counts from when the page
    // has its pictures.
    if(s==='playing'&&track&&track.currentTime!==was)log.began=true
    log.said||=document.getElementById('status')?.textContent.match(/^Sound unavailable.*/)?.[0]??''
    if(s!=='playing'||!track||track.currentTime!==was||track.ended){was=track?.currentTime??0;stood=0;note=undefined;since=s==='playing'&&!track?.ended?now:0}
    else if(!since)since=document.getElementById('screen').hasAttribute('aria-busy')?0:now
    else if(++stood&&now-since>150){if(!note)log.mute.push(note=[at,0]);note[1]=Math.round(now-since)}
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  document.addEventListener('DOMContentLoaded',()=>new MutationObserver(()=>{const o=document.getElementById('screen');log.waits.push([+document.getElementById('position').value,o.hasAttribute('aria-busy')?'waits':'goes on',Math.round(performance.now())])}).observe(document.getElementById('screen'),{attributes:true,attributeFilter:['aria-busy']}))
},rate)
if(process.env.SLOW)await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.SLOW)})
await page.goto(site.url+(+from?'#t='+from:''))
await page.waitForFunction(first=>(first?!document.body.classList.contains('loading'):document.body.dataset.state==='paused')&&!document.querySelector('#screen').hasAttribute('aria-busy'),!+from,{timeout:120000})
await page.click(+from?'#play':'#start')
const end=Date.now()+Number(long)*1000,heard=[];let said=''
while(Date.now()<end){
  await page.waitForTimeout(1000)
  const now=await page.evaluate(()=>[document.body.dataset.state,+document.getElementById('position').value,document.getElementById('caption').textContent,performance.memory.usedJSHeapSize/1e6|0])
  if(now[2]!==said){said=now[2];heard.push([now[1],said])}
  if(now[0]==='end')break
}
await page.waitForTimeout(1600);await page.screenshot({path:out+'/end.jpg',type:'jpeg',quality:88})
const seen=await page.evaluate(()=>window.seen)
const rest=seen.asked.filter(([,n])=>/ending/.test(n))
console.log('state',await page.evaluate(()=>document.body.dataset.state+' '+document.getElementById('elapsed').textContent))
console.log('of the ending, first asked at',rest[0]?.[0],'last at',rest.at(-1)?.[0],rest.length+' requests',(rest.reduce((s,e)=>s+e[2],0)/1e6).toFixed(2)+' MB; twice:',rest.map(e=>e[1]).filter((n,i,a)=>a.indexOf(n)!==i).length)
const per={};for(const [t,n,b] of rest){const k=Math.floor(t/10)*10;per[k]=(per[k]??0)+b/1e6}
console.log('MB by film time',JSON.stringify(Object.fromEntries(Object.entries(per).map(([k,v])=>[k,+v.toFixed(2)]))))
console.log('waits',JSON.stringify(seen.waits))
console.log('late pictures (over '+Math.round(2100/rate)+' ms)',seen.late.length,JSON.stringify([...seen.late].sort((a,b)=>b[1]-a[1]).slice(0,14)))
// Before anything plays the page may wait, and the sound has a second to start.
// From then on every wait is a halt. One picture may take 180 ms, at 60 a second
// and at 30: on a busy machine the longest of 155,000 took 167 without any halt.
const begun=(seen.gaps[0]?.[0]??0)+1,halts=[
  ...seen.waits.filter(([t,what])=>what==='waits'&&t>begun).map(([t])=>'the film waits at '+t),
  ...seen.began?seen.mute.filter(([t,ms])=>t>begun||ms>1000).map(([t,ms])=>'the sound stands still for '+ms+' ms at '+t):['the sound never started'],
  ...seen.said?['the page says: '+seen.said]:[],
  ...seen.gaps.filter(([t,ms])=>t>begun&&ms>180).map(([t,ms])=>'one picture stands for '+ms+' ms at '+t)]
wrong.push(...halts)
writeFileSync(out+'/log.json',JSON.stringify({seen,heard,wrong}))
console.log('heard',heard.length,JSON.stringify(heard.slice(0,14)))
const [state,at,length]=await page.evaluate(()=>[document.body.dataset.state,...['value','max'].map(k=>+document.getElementById('position')[k])])
if(+from+Number(long)>length+20&&!(state==='end'&&length-at<.05))wrong.push('stopped at '+at+' of '+length+', '+state)
console.log(wrong.length?'WRONG '+JSON.stringify([...new Set(wrong)].slice(0,8)):'nothing wrong')
await browser.close();await site.close()
process.exitCode=wrong.length?1:0
