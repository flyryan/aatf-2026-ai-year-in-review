// Somebody who jumps a lot: through the whole film in steps, then from part to
// part of the ending. Every place has to stand, and the page has to survive it.
//   node tools/ending/join/hop.mjs [950x550] [rounds] [step in seconds] [from-to,from-to…]
import {chromium} from 'playwright'
import {hosted} from '../hosted.mjs'
import {start,landing,stations,at,ends} from '../../../src/ending/timing.ts'
import {lead,last,extra} from '../../previously-film.mjs'
const [size='950x550',rounds='2',step='20',parts='5-1860']=process.argv.slice(2),[width,height]=size.split('x').map(Number)
const site=await hosted(),browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width,height}}),wrong=[];let place=0
page.on('crash',()=>wrong.push('the page crashed at '+place))
page.on('pageerror',e=>wrong.push(place+' '+e.message))
page.on('console',m=>{if(m.type()==='error')wrong.push(place+' '+m.text().slice(0,300))})
const settled=()=>page.waitForFunction(()=>!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:120000})
const go=async t=>{
  place=t;const began=Date.now()
  await page.evaluate(t=>{const p=document.querySelector('#position');p.value=String(t);p.dispatchEvent(new Event('input'))},t)
  await settled()
  return Date.now()-began
}
try{
  await page.goto(site.url+'#t=1800');await page.waitForFunction(()=>document.body.dataset.state==='paused',null,{timeout:60000});await settled()
  let jumps=0
  for(const part of parts.split(',')){const [a,b]=part.split('-').map(Number);for(let t=a;t<=b;t+=Number(step)){await go(t);jumps++}}
  const after=!extra?[]:[...[.02,.13,.36,.55,.68,.82,.92].map(part=>start+lead+part*landing),...last==='credits'?stations.map(([id])=>start+lead+landing+at[id]+6):[],start+lead+ends[last]]
  for(let r=0;r<Number(rounds);r++)console.log('round '+(r+1)+':',(await after.reduce(async(done,t)=>[...await done,Math.round(t)+' s '+await go(t)+' ms'],[])).join(', '))
  console.log(jumps+' jumps through the film, '+rounds+' rounds through the ending')
}catch(e){wrong.push(e.message.split('\n')[0])}
console.log(wrong.length?wrong.join('\n'):'nothing wrong');process.exitCode=wrong.length?1:0
await browser.close().catch(()=>{});await site.close()
