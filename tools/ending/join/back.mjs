// Somebody changes his mind while a part of the ending is still being built: jumps
// into the credits and back, leaves "Look around" twice or before it has opened. Two
// places that both want to be built must not clear each other away for ever, and the
// morning has to come back.
//   node tools/ending/join/back.mjs OUT 1280x720
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import sharp from 'sharp'
import {hosted} from '../hosted.mjs'
import {joins,landing,duration,at} from '../place.mjs'
const [out,size='1280x720']=process.argv.slice(2),[width,height]=size.split('x').map(Number),most=25000,wrong=[]
mkdirSync(out,{recursive:true})
const site=await hosted(),browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
const near=joins+landing+at.swirl+11,far=joins+landing+at.names+8,end=joins+duration
async function visit(name,t,still,what){
  const page=await browser.newPage({viewport:{width,height},...(still?{reducedMotion:'reduce'}:{})}),fault=text=>{wrong.push(name+': '+text)}
  page.on('pageerror',e=>fault(e.message));page.on('console',m=>{if(m.type()==='error')fault(m.text().slice(0,200))})
  const free=()=>page.waitForFunction(()=>!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:most})
  const kit={page,fault,
    seek:t=>page.evaluate(t=>{const r=document.querySelector('#position');r.value=String(t);r.dispatchEvent(new Event('input'))},t),
    // How long the player still waits, or that it never stops waiting.
    async stands(){const since=Date.now();await page.waitForTimeout(150);try{await free();return Date.now()-since+' ms'}catch{fault('the film still waits after '+most/1000+' s');return 'never'}},
    // Two places that clear each other away let a still picture stand. Only the running film stops.
    async runs(t){
      await page.keyboard.press('k');const since=Date.now()
      try{await page.waitForFunction(t=>Number(document.querySelector('#position').value)>t,t+4,{timeout:most});return Date.now()-since+' ms'}
      catch{fault('the film does not run on, it stops at '+await page.evaluate(()=>document.querySelector('#position').value));return 'never'}
    },
    async light(file){const shot=await page.screenshot({type:'jpeg',quality:80,path:out+'/'+file+'.jpg'}),{channels}=await sharp(shot).stats();return Math.round(channels.reduce((s,c)=>s+c.mean,0)/3)},
    // The end screen, and the morning on it.
    async morning(){await page.waitForFunction(()=>{const a=document.querySelector('#after');return a&&!a.hidden&&!a.classList.contains('early')},null,{timeout:60000});await page.waitForTimeout(1500)},
    // With the mouse alone, as a visitor does it.
    async press(selector){const b=await page.locator(selector).boundingBox();await page.mouse.click(b.x+b.width/2,b.y+b.height/2)}
  }
  await page.goto(site.url+'#t='+t)
  await page.waitForFunction(()=>!document.body.classList.contains('loading')&&!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:120000})
  try{console.log(name+': '+await what(kit))}catch(e){fault(e.message.split('\n')[0])}
  await page.close()
}
// From December, where nothing of the credits is built yet.
await visit('into the credits and back before they stand',joins-200,false,async({page,seek,stands,runs})=>{
  await seek(far);await page.waitForTimeout(250);await seek(near);return 'stands after '+await stands()+', four seconds of film take '+await runs(near)
})
await visit('the same over the very start of the film',joins-200,false,async({page,seek,stands,runs})=>{
  await seek(far);await page.waitForTimeout(250);await seek(0);const first=await stands();await seek(near);return 'stands after '+first+' and '+await stands()+', four seconds of film take '+await runs(near)
})
await visit('Look around, Back twice, and at once to the scrubber',end,false,async({page,fault,press,stands,morning})=>{
  await morning();await press('#after [data-look]');await page.waitForSelector('#walk.there',{timeout:60000});await page.waitForTimeout(1500)
  await press('#walk .out');await page.waitForTimeout(90);await press('#walk .out');await page.waitForTimeout(150)
  if(await page.evaluate(()=>document.querySelector('#walk').open))await page.waitForFunction(()=>!document.querySelector('#walk').open,null,{timeout:most})
  const r=await page.locator('#position').boundingBox(),length=await page.evaluate(()=>Number(document.querySelector('#position').max))
  await page.mouse.click(r.x+r.width*near/length,r.y+r.height/2);const how=await stands(),t=await page.evaluate(()=>Number(document.querySelector('#position').value))
  // The width of the knob moves a click by some seconds, on a phone by half a minute.
  if(Math.abs(t-near)>60)fault('the jump went to '+t)
  return 'stands after '+how
})
for(const still of [false,true])await visit('Look around, and Back before it has opened'+(still?', with less motion':''),end,still,async({page,fault,press,morning,light})=>{
  const file='back'+(still?'-still':'');await morning();const before=await light(file+'-before')
  await press('#after [data-look]');await page.waitForTimeout(40)
  const early=!await page.evaluate(()=>document.querySelector('#walk').classList.contains('there'));await press('#walk .out')
  const since=Date.now();let now=0
  do{await page.waitForTimeout(400);now=await light(file+'-after')}while(Math.abs(now-before)>before*.1&&Date.now()-since<8000)
  if(Math.abs(now-before)>before*.1)fault('the morning does not come back: brightness '+now+' instead of '+before)
  return (early?'':'(it had already opened) ')+'the morning is back after '+(Date.now()-since)+' ms'
})
console.log(wrong.length?'WRONG '+JSON.stringify([...new Set(wrong)]):'nothing wrong')
await browser.close();await site.close()
process.exitCode=wrong.length?1:0
