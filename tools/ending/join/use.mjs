// What a visitor's hand does over the landing and the credits, on the hosted
// page: pause, drag, jump back, full screen, still pictures, turning the phone,
// and everything at the end.   node tools/ending/join/use.mjs OUT 1280x720
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {hosted} from '../hosted.mjs'
import {last} from '../../previously-film.mjs'
import {joins,landing} from '../place.mjs'
const [out,size]=process.argv.slice(2),[width,height]=size.split('x').map(Number),touch=Math.min(width,height)<500
mkdirSync(out,{recursive:true})
const site=await hosted(),browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width,height},...(touch?{hasTouch:true,isMobile:true,deviceScaleFactor:2}:{})}),wrong=[];let doing='',n=0
page.on('pageerror',e=>wrong.push(doing+': '+e.message));page.on('crash',()=>wrong.push(doing+': crash'))
page.on('console',m=>{if(m.type()==='error')wrong.push(doing+': '+m.text().slice(0,300))})
page.on('response',r=>{if(r.status()>=400)wrong.push(r.status()+' '+r.url())})
await page.addInitScript(()=>{const Own=window.Audio;window.Audio=class extends Own{constructor(...a){super(...a);window.track=this}}
  document.addEventListener('loadstart',e=>{if(e.target.id==='soundtrack')window.track=e.target},true)})
const now=()=>page.evaluate(()=>{const s=document.querySelector('#screen');return {state:document.body.dataset.state,time:+document.querySelector('#position').value,sound:track.currentTime,quiet:track.paused,
  on:[...document.querySelectorAll('#theater canvas')].filter(c=>c.offsetParent).at(-1)?.id,busy:s.hasAttribute('aria-busy'),clock:document.querySelector('#elapsed').textContent,
  small:[...document.querySelectorAll('#theater canvas')].filter(c=>c.offsetParent).map(c=>c.id+' '+[c.width,c.height].join('x')).join(', '),month:document.querySelector('#chapters [aria-current]')?.textContent.trim()}})
const stands=()=>page.waitForFunction(()=>!track.seeking&&!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:120000})
const shot=async name=>{await page.screenshot({path:out+'/'+String(n++).padStart(2,'0')+'-'+name+'.jpg',type:'jpeg',quality:80})}
const must=(ok,what,seen)=>{if(!ok)wrong.push(doing+': '+what+' '+JSON.stringify(seen))}
const step=async(name,does)=>{doing=name;try{await does()}catch(e){wrong.push(name+': '+e.message.split('\n')[0])}await shot(name.replace(/\W+/g,'-')).catch(()=>{});console.log(name,JSON.stringify(await now().catch(()=>null)))}
const x=async t=>page.evaluate(t=>{const r=document.querySelector('#position'),b=r.getBoundingClientRect();return [b.left+7+(b.width-14)*t/r.max,b.top+b.height/2]},t)
const drag=async(a,b)=>{const [x0,y]=await x(a),[x1]=await x(b);await page.mouse.move(x0,y);await page.mouse.down();for(let i=1;i<=8;i++){await page.mouse.move(x0+(x1-x0)*i/8,y);await page.waitForTimeout(40)}}
await page.goto(site.url+'#t='+(joins+12));await page.waitForFunction(()=>document.body.dataset.state==='paused',null,{timeout:60000});await stands()
await step('a link into the landing',async()=>{const s=await now();must(Math.abs(s.time-joins-12)<.1&&s.on==='landing','not there',s)})
await step('plays',async()=>{await page.click('#play');await page.waitForTimeout(3000);const s=await now();must(s.state==='playing'&&s.time>joins+13.5&&Math.abs(s.time-s.sound)<.12,'clock and sound',s)})
await step('pauses',async()=>{await page.keyboard.press('k');const a=await now();await page.waitForTimeout(700);const b=await now();must(b.state==='paused'&&b.quiet&&a.time===b.time,'goes on',b)})
await step('back into December',async()=>{await page.evaluate(t=>{const p=document.querySelector('#position');p.value=t;p.dispatchEvent(new Event('input'))},joins-1.5);await stands();const s=await now();must(s.on==='screen','which canvas',s)})
await step('plays over the join',async()=>{await page.keyboard.press('k');await page.waitForTimeout(3200);const s=await now();must(s.on==='landing'&&s.time>joins+.5&&Math.abs(s.time-s.sound)<.12,'over the join',s)})
const far=last==='credits'?joins+landing+128:joins+28
await step('drags',async()=>{
  await drag((await now()).time,far);await page.waitForTimeout(500);await shot('while dragging');await page.mouse.up();await page.waitForTimeout(400);await stands();await page.waitForTimeout(1500)
  const s=await now();must(s.state==='playing'&&Math.abs(s.time-far)<9,'after the drag',s)})
await step('sources over the credits',async()=>{
  const a=await now();await page.keyboard.press('s');await page.locator('#notes').waitFor();await page.waitForTimeout(900);await shot('sources');const b=await now()
  must(b.quiet&&b.state==='paused','the film goes on behind them',b);must(Math.abs(b.time-a.time)<3,'the place is lost',b)
  must(await page.locator('#month').inputValue(),'no month',b)
  await page.locator('#notes #close').click();await page.waitForTimeout(300);if((await now()).state!=='playing')await page.keyboard.press('k');await page.waitForTimeout(1500)
  const c=await now();must(c.state==='playing'&&c.time>b.time+.5&&c.on===a.on,'does not go on',c)})
await step('a story from there',async()=>{
  // Sources opens where the film is, at the ending. December's stories are one month back.
  await page.keyboard.press('s');await page.locator('#month').selectOption({label:'December'});await page.locator('#story-openai-slowed [data-jump]').click();await page.waitForTimeout(600);await stands();await page.waitForTimeout(1500)
  const s=await now();must(s.on==='screen'&&s.state==='playing'&&s.time<joins&&s.time>joins-12,'not in December',s)
  await page.evaluate(t=>{const p=document.querySelector('#position');p.value=t;p.dispatchEvent(new Event('input'))},far);await stands()
  const back=await now();must(back.on===(last==='credits'?'hall':'landing'),'not back',back)})
if(!touch)await step('the small pictures',async()=>{
  for(const t of [joins-4,joins+20,far,(await page.evaluate(()=>+document.querySelector('#position').max))-3]){
    const [px,py]=await x(t);
    // A hand is never quite still. The first move only brings the bar back.
    let there=false
    for(let i=0;i<40&&!there;i++){await page.mouse.move(px+i%2,py);await page.waitForTimeout(100);there=await page.evaluate(()=>!document.querySelector('#peek').hidden&&!document.querySelector('#peek canvas').style.visibility)}
    must(there,'no picture over '+t,there)
    
    const said=await page.locator('#peek span').textContent(),[m,s]=said.split(':').map(Number);must(Math.abs(m*60+s-t)<4,'names another time than '+t,said);await shot('peek '+said)
  }
  await page.mouse.move(width/2,height/3)})
await step('full screen',async()=>{await page.keyboard.press('f');await page.waitForTimeout(900);const s=await page.evaluate(()=>document.fullscreenElement?.tagName);must(s,'no full screen',s)})
await step('and back',async()=>{await page.keyboard.press('f');await page.waitForTimeout(900);must(!await page.evaluate(()=>document.fullscreenElement),'still full','')})
await step('bar goes away',async()=>{await page.mouse.move(width/2,height/3);await page.waitForTimeout(4500)})
await step('still pictures',async()=>{
  await page.mouse.move(width/2,height/2);await page.keyboard.press('k');await page.click('#reduce');await page.waitForTimeout(500);await page.keyboard.press('k');await page.waitForTimeout(1500)
  const s=await now();must(s.state==='playing','plays on',s)})
await step('moving again',async()=>{await page.click('#reduce');await page.waitForTimeout(800)})
await step('turned',async()=>{await page.setViewportSize({width:height,height:width});await page.waitForTimeout(1500)})
await step('turned back',async()=>{await page.setViewportSize({width,height});await page.waitForTimeout(1200)})
await step('the end',async()=>{await page.keyboard.press('k');await page.keyboard.press('End');await stands();await page.waitForTimeout(1800);const s=await now();must(s.state==='end','not at the end',s)})
const button=sel=>page.locator('#after '+sel)
if(last==='credits'){
  await step('looks around',async()=>{await button('[data-look]').click();await page.waitForTimeout(6000)})
  await step('leaves the hall',async()=>{await page.keyboard.press('Escape');await page.waitForTimeout(2500);const s=await now();must(s.state==='end','not at the end',s)})
}
for(const [sel,room] of [['[data-listen]','making'],['[data-town]','town']])await step('opens '+room,async()=>{
  if(!await button(sel).isVisible()){console.log('(only in Sources here)');return}
  await button(sel).click();await page.locator('#'+room).waitFor();await page.waitForTimeout(2500);await shot(room);await page.locator('#'+room+' '+(room==='making'?'#back':'#close')).click();await page.waitForTimeout(500);const s=await now();must(s.state==='end','not at the end',s)})
await step('sources',async()=>{await button('[data-sources]').click();await page.locator('#notes').waitFor();await page.waitForTimeout(600)})
await step('sources closed',async()=>{await page.locator('#notes #close').click();await page.waitForTimeout(400)})
await step('plays again',async()=>{await button('[data-again]').click();await page.waitForTimeout(2500);const s=await now();must(s.state==='playing'&&s.time<6&&s.on==='screen','from the start',s)})
console.log(wrong.length?'WRONG\n'+[...new Set(wrong)].join('\n'):'nothing wrong');process.exitCode=wrong.length?1:0
await browser.close().catch(()=>{});await site.close()
