// Run the offline proof with WebGL completely disabled, then remove and
// restore an active context halfway through a shot. Neither action should
// interrupt the native audio clock or the player's controls.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {duration} from '../../src/astra/cues.ts'
import {exposures} from '../../src/astra/exposures.ts'

const url=pathToFileURL('AATF-2026-Astra.html').href
const sizes=[[1280,720],[393,852],[844,390],[320,568],[568,320],[820,1180],[640,640]]
const contactTimes=[]
for(let k=0;k<duration*60;k++){
  const {a,b}=exposures(k/60)
  if(a===b&&a!==contactTimes.at(-1)?.[0])contactTimes.push([a,k/60+.16])
}
assert.equal(contactTimes.length,24)

for(const disabled of [true,false]){
  const args=['--mute-audio']
  if(disabled)args.push('--disable-webgl')
  else{
    args.push('--enable-gpu','--enable-unsafe-swiftshader')
    if(process.platform==='darwin')args.push('--enable-features=Metal')
  }
  const browser=await chromium.launch({channel:process.env.ASTRA_BROWSER||'chrome',args})
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1280,height:720},reducedMotion:'no-preference'})
    page.setDefaultTimeout(9000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,188))})
    page.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push(r.url().slice(0,96))})
    if(!disabled)await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(...args){
        const ctx=get.apply(this,args)
        if(args[0]==='webgl2')window.simulate=ctx.getExtension('WEBGL_lose_context')
        return ctx
      }
    })
    const seek=t=>page.evaluate(t=>{
      const input=document.getElementById('position')
      input.value=t
      input.dispatchEvent(new Event('input'))
    },t)
    const resize=async(width,height)=>{
      await page.setViewportSize({width,height})
      await page.waitForFunction(([w,h])=>{
        const frame=document.getElementById('screen')
        return frame.width===w&&frame.height===h
      },[width,height])
    }
    const thumbnail=()=>page.evaluate(()=>{
      const canvas=document.createElement('canvas')
      canvas.width=30;canvas.height=30
      const c=canvas.getContext('2d')
      c.drawImage(document.getElementById('screen'),0,0,30,30)
      const pixels=c.getImageData(0,0,30,30).data
      let sum=0
      for(let i=0;i<pixels.length;i+=4)sum+=pixels[i]+pixels[i+1]+pixels[i+2]
      return sum>12000?canvas.toDataURL():''
    })
    await page.goto(url)
    await page.waitForSelector('#start:enabled')
    assert.equal(await page.isVisible('.print-note'),disabled)
    if(disabled){
      for(const [w,h] of sizes){
        await resize(w,h)
        const overlap=await page.evaluate(()=>{
          const area=sel=>document.querySelector(sel).getBoundingClientRect()
          const a=area('.print-note'),b=area('#start')
          return a.bottom>b.top||a.right>innerWidth||a.left<0||b.bottom>innerHeight
        })
        assert.ok(!overlap,'Still edition label overlaps at '+w+'×'+h)
      }
    }
    await page.click('#start')
    await page.waitForFunction(()=>+document.getElementById('position').value>.15)
    if(disabled){
      await page.keyboard.press('k')
      for(const size of [sizes[0],sizes[1],sizes[6]]){
        await resize(...size)
        const pictures=new Set()
        for(const [,t] of contactTimes){
          await seek(t)
          pictures.add(await thumbnail())
        }
        assert.equal(pictures.size,24)
        assert.ok(!pictures.has(''))
      }
      console.log('All 24 stills played offline in wide, square and phone formats without WebGL')
    }else{
      await seek(17.2)
      await page.evaluate(()=>window.simulate.loseContext())
      await page.waitForSelector('#screen[data-astra-stills]')
      await page.waitForFunction(()=>+document.getElementById('position').value>17.57)
      assert.ok(await thumbnail())
      await page.evaluate(()=>window.simulate.restoreContext())
      await page.waitForSelector('#screen:not([data-astra-stills])')
      await page.waitForFunction(()=>+document.getElementById('position').value>18)
      assert.ok(await thumbnail())
      await page.keyboard.press('k')
      await seek(22.17)
      const first=await thumbnail()
      await seek(22.18)
      assert.ok(first&&first!==await thumbnail())
      assert.ok(await page.isVisible('#reduce'))
      console.log('Context removed and restored during the train. Audio advanced and motion returned.')
    }
    await seek(duration)
    await page.waitForSelector('#replay:visible')
    assert.deepEqual(errors,[])
  }finally{
    await browser.close()
  }
}
