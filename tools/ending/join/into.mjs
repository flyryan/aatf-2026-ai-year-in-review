// Whoever watches comes from December into the ending without a halt, however he got there.
//   node tools/ending/join/into.mjs [--size 1280x720] [--slow 4] [--rate 30] ["CASE" …]
// A case is what somebody does, in film seconds from the join, one word after the other:
//   go=-60 speed=2 play until=-5 pause=12 play until=3
// go: the first one is the link, later ones jump. pause: for so many seconds of the clock.
// size: the phone is turned. until: plays on to there. --slow is a processor so many times slower,
// --rate a screen that shows so many pictures a second. Every halt from half a second before the
// join on is a fault, however short.
import {chromium} from 'playwright'
import {hosted} from '../hosted.mjs'
import {joins} from '../place.mjs'
const opt={size:'1280x720',slow:'1',rate:'60'},cases=[],args=process.argv.slice(2)
while(args.length){const a=args.shift();if(a.startsWith('--'))opt[a.slice(2)]=args.shift();else cases.push(a)}
if(!cases.length)cases.push('go=-60 play until=3','go=-90 speed=2 play until=3','go=-15 play until=3','go=-40 play until=-1 pause=12 play until=3','go=5 play until=12 go=-10 until=3','go=-40 play until=-3 size=720x1280 until=3')
const [w,h]=opt.size.split('x').map(Number),site=await hosted(),browser=await chromium.launch({channel:'chrome',args:['--mute-audio',...process.platform==='linux'?['--enable-gpu']:[]]}),wrong=[]
for(const text of cases){
  const page=await browser.newPage({viewport:{width:w,height:h},...w<h?{hasTouch:true,isMobile:true,deviceScaleFactor:2}:{}})
  page.on('pageerror',e=>wrong.push(text+': '+e.message))
  await page.addInitScript(rate=>{
    if(rate<60){
      const real=requestAnimationFrame.bind(window);let id=0,last=0,due=new Map
      const turn=now=>{real(turn);if(now-last<1000/rate-4)return;last=now;const all=due;due=new Map;for(const f of all.values())f(now)}
      real(turn);window.requestAnimationFrame=f=>{due.set(++id,f);return id};window.cancelAnimationFrame=i=>{due.delete(i)}
    }
    const halts=window.halts=[];let since,where
    document.addEventListener('DOMContentLoaded',()=>{
      const screen=document.getElementById('screen')
      new MutationObserver(()=>{
        const waits=screen.hasAttribute('aria-busy')
        if(waits&&since===undefined){since=performance.now();where=+document.getElementById('position').value}
        else if(!waits&&since!==undefined){halts.push([where,Math.round(performance.now()-since)]);since=undefined}
      }).observe(screen,{attributes:true,attributeFilter:['aria-busy']})
    })
  },+opt.rate)
  if(+opt.slow>1)await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate',{rate:+opt.slow})
  const toggle=plays=>page.evaluate(plays=>{if((document.body.dataset.state==='playing')!==plays)document.getElementById('play').click()},plays)
  let here=false
  try{
    for(const [what,value] of text.split(/\s+/).map(s=>s.split('='))){
      const at=joins+Number(value)
      if(what==='go'&&!here){here=true;await page.goto(site.url+'#t='+at);await page.waitForFunction(()=>!document.body.classList.contains('loading')&&!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:120000})}
      else if(what==='go')await page.evaluate(at=>{const r=document.getElementById('position');r.value=String(at);r.dispatchEvent(new Event('input'))},at)
      else if(what==='speed'){await page.click('#speed');await page.click(`[data-speed="${value}"]`)}
      else if(what==='play')await toggle(true)
      else if(what==='pause'){await toggle(false);await page.waitForTimeout(value*1000)}
      else if(what==='size'){const [width,height]=value.split('x').map(Number);await page.setViewportSize({width,height})}
      else if(what==='until')await page.waitForFunction(at=>+document.getElementById('position').value>=at&&!document.querySelector('#screen').hasAttribute('aria-busy'),at,{timeout:240000,polling:5})
      else throw Error('What is '+what+'?')
    }
    const halts=(await page.evaluate(()=>window.halts)).filter(([at])=>at>joins-.5)
    console.log(text+':',halts.length?halts.map(([at,ms])=>ms+' ms at '+(at-joins).toFixed(2)).join(', '):'no halt')
    if(halts.length)wrong.push(text+': the film stands still')
  }catch(e){wrong.push(text+': '+e.message.split('\n')[0])}
  await page.close()
}
console.log(wrong.length?'WRONG '+JSON.stringify([...new Set(wrong)].slice(0,8)):'nothing wrong')
await browser.close();await site.close()
process.exitCode=wrong.length?1:0
