// Somebody at the film: jumps as people make them, a moment of watching in
// between, then a stretch of plain watching.  Does the page live through it?
//   node tools/ending/join/person.mjs URL jumps from watch [size]     jumps: a number, or "drag"
import {chromium} from 'playwright'
import {execSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
const [url,jumps,from,watch,size='1280x720']=process.argv.slice(2),[width,height]=size.split('x').map(Number)
const site=url==='here'?await (await import('../hosted.mjs')).hosted():{url,async close(){}}
// DUMPS=folder keeps Chrome's own crash report, which stays on this machine.
const dumps=process.env.DUMPS;if(dumps)mkdirSync(dumps,{recursive:true})
const b=await chromium.launch({channel:'chrome',...dumps?{ignoreDefaultArgs:['--disable-breakpad']}:{},args:['--mute-audio',...process.platform==='linux'?['--enable-gpu','--enable-unsafe-swiftshader']:[],...dumps?['--enable-crash-reporter','--crash-dumps-dir='+dumps]:[]]}),p=await b.newPage({viewport:{width,height}})
let at=0,dead='',mem=''
p.on('crash',()=>{dead='page process'});p.on('pageerror',e=>console.log(at,e.message.slice(0,200)))
const how=process.env.HOW;if(how)await p.addInitScript(how=>{window.how=how},how)
await p.addInitScript(()=>{const make=window.createImageBitmap,close=ImageBitmap.prototype.close;window.maps={made:0,closed:0,open:0,most:0,after:0};const size=new WeakMap()
  window.createImageBitmap=async(x,...a)=>{const m=await make(x,...a);const n=m.width*m.height*4/1e6;maps.made++;maps.open+=n;maps.most=Math.max(maps.most,maps.open);size.set(m,n);return m}
  ImageBitmap.prototype.close=function(){maps.closed++;if(window.how==='keep')return;maps.open-=size.get(this)??0;size.delete(this);return close.call(this)}
  const draw=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(i,...a){if(i instanceof ImageBitmap&&!i.width)maps.after++;return draw.call(this,i,...a)}})
const cdp=await b.newBrowserCDPSession()
const weigh=async()=>{const {processInfo}=await cdp.send('SystemInfo.getProcessInfo');return processInfo.filter(x=>/renderer|GPU/.test(x.type)).map(x=>{try{return x.type+' '+Math.round(+execSync('ps -o rss= -p '+x.id)/1024)}catch{return x.type+' gone'}}).join(', ')}
const go=async t=>{at=t;await p.evaluate(t=>{const r=document.querySelector('#position');r.value=String(t);r.dispatchEvent(new Event('input'))},t);await p.waitForFunction(()=>!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:90000})}
const state=async()=>{const s=await p.evaluate(()=>[+document.querySelector('#position').value,maps]);at=s[0];mem=await weigh();return JSON.stringify(s[1])}
let seed=Number(process.env.SEED??1);const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;let bits=''
try{
  await p.goto(url==='here'?site.url:url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!document.body.classList.contains('loading'),null,{timeout:120000});await p.waitForTimeout(1500);await p.click('#start');await p.waitForTimeout(2000)
  const max=await p.evaluate(()=>+document.querySelector('#position').max)
  if(jumps==='drag'){
    // The hand on the slider, there and back, letting go at `from`.
    await p.mouse.move(width/2,height/2);const box=await p.locator('#position').boundingBox(),x=t=>box.x+7+(box.width-14)*t/max,y=box.y+box.height/2
    await p.mouse.move(x(30),y);await p.mouse.down();for(const [a,z] of [[30,max-20],[max-20,60],[60,Number(from)]])for(let i=0;i<=90;i++){await p.mouse.move(x(a+(z-a)*i/90),y);await p.waitForTimeout(55)}
    await p.mouse.up();await p.waitForTimeout(3000)
  }else{
    const pause=Number(process.env.PAUSE??0)
    for(let i=0;i<Number(jumps);i++){await go(process.env.EVEN?5+(max-10)*((i+.5)/Number(jumps)):rand()*(max-20));await p.waitForTimeout(pause||1000+2000*rand())}
    await go(Number(from))
  }
  if(await p.evaluate(()=>document.body.dataset.state)!=='playing')await p.keyboard.press('k')
  bits=await state()
  for(let i=0;i<Number(watch);i+=1){await p.waitForTimeout(1000);bits=await state()}
}catch(e){if(!dead)dead='test: '+e.message.split('\n')[0]}
console.log((!dead?'lived   ':dead==='page process'?'CRASHED ':'STOPPED ')+[url.slice(0,24),how??'as is',jumps,'from',from,'watched',watch,size].join(' ')+' | '+(dead?dead+' at '+at.toFixed(1)+' ':'to '+at.toFixed(1)+' ')+'| MB '+mem+' | bitmaps '+bits)
await b.close().catch(()=>{});await site.close()
