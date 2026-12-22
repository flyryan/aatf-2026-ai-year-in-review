// Exercise the published form of the standalone short with the network off.
// This also covers in-place scrubbing between the 2D desk and both 3D worlds.
import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
import {pathToFileURL} from 'node:url'
import {cues,duration,credit} from '../../src/astra/cues.ts'
import {sounds} from '../../src/astra/sounds.ts'

const args=['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']
if(process.platform==='darwin')args.push('--enable-features=Metal')
const apple=process.argv.includes('--webkit')
const browser=apple?await webkit.launch():await chromium.launch({channel:process.env.ASTRA_BROWSER||'chrome',args})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720},offline:true,reducedMotion:'no-preference'})
  if(apple)await page.addInitScript(()=>{
    // Silence only this test page, leaving the real media clock active.
    const start=HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play=function(){this.volume=0;return start.call(this)}
  })
  await page.addInitScript(()=>{
    // Count canvas uploads, excluding the fixed atlas and the numbering.
    const gl=WebGL2RenderingContext.prototype,upload=gl.texSubImage2D
    window.deskUploads=0
    gl.texSubImage2D=function(...args){
      const source=args.at(-1),frame=document.getElementById('screen')
      if(source instanceof HTMLCanvasElement&&source.width===frame?.width&&source.height===frame?.height)window.deskUploads++
      return upload.apply(this,args)
    }
  })
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  page.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push(r.url().slice(0,96))})
  page.setDefaultTimeout(15000)
  const seek=t=>page.evaluate(t=>{
    const p=document.getElementById('position')
    p.value=String(t);p.dispatchEvent(new Event('input',{bubbles:true}))
  },t)
  const resize=async(width,height)=>{
    await page.setViewportSize({width,height})
    await page.waitForFunction(([w,h])=>{
      const frame=document.getElementById('screen')
      return frame.width===w&&frame.height===h
    },[width,height])
  }
  const state=()=>page.getAttribute('body','data-state')
  const frame=()=>page.evaluate(()=>{
    const thumb=document.createElement('canvas')
    thumb.width=64;thumb.height=48
    const c=thumb.getContext('2d')
    c.drawImage(document.getElementById('screen'),0,0,64,48)
    return thumb.toDataURL()
  })
  // A warmed-up 1 px texture used to reject the live full-size plate. Test
  // the actual image on both sides of the cut, including mid-shot resizes.
  const thumbnail=()=>page.evaluate(()=>{
    const d=document.createElement('canvas')
    d.width=48;d.height=48
    const ctx=d.getContext('2d')
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(document.getElementById('screen'),0,0,d.width,d.height)
    return [...ctx.getImageData(0,0,d.width,d.height).data].filter((_,i)=>i%4===1)
  })
  const progress=()=>page.waitForFunction(()=>{
    const t=+document.getElementById('position').value
    return document.body.dataset.state==='playing'&&t>.22&&t<2
  })
  const started=Date.now()
  await page.goto(pathToFileURL('AATF-2026-Astra.html').href,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#start:not([disabled])')
  console.log('Offline start ready in',Date.now()-started,'ms')
  assert.equal(await state(),'poster')
  assert.equal(Number(await page.getAttribute('#position','max')),duration)
  await page.click('#start')
  await progress()
  await page.keyboard.press('k')
  assert.equal(await state(),'paused')
  await seek(2.7)
  assert.equal(await page.textContent('[data-astra-credit]'),credit)
  await page.waitForFunction(()=>document.querySelector('#legends').getAnimations().length===0)
  for(const size of [[320,568],[393,852],[844,390],[568,320],[820,1180],[1280,720]]){
    await resize(...size)
    const byline=await page.locator('[data-astra-credit]').boundingBox()
    const buttons=await page.locator('#position').boundingBox()
    assert.ok(byline.y+byline.height<=buttons.y,'Subtitle crosses the player in '+size.join('×'))
    assert.ok(byline.y>size[1]*.59,'Subtitle drifted into the scene')
  }
  assert.equal(await page.isVisible('#sounds'),false)
  await page.click('#cc')
  assert.equal(await page.getAttribute('#cc','aria-pressed'),'true')
  for(const size of [[320,568],[375,667],[412,915],[530,900],[572,940],[640,640],[480,320],[736,414],[1280,720]]){
    await resize(...size)
    for(const t of [3.3,45.2,duration]){
      await seek(t)
      const bad=await page.evaluate(()=>{
        const nodes=[...document.querySelectorAll('#modes button,#bar button,#bar time,#position,#sounds span,[data-astra-credit]')]
          .filter(n=>n.offsetWidth&&getComputedStyle(n).opacity!=='0'&&(!n.matches('#sounds span')||n.textContent))
        return nodes.filter((n,i)=>{
          const a=n.getBoundingClientRect()
          if(n.tagName==='BUTTON'&&n.scrollWidth>n.clientWidth+1)return true
          if(a.right>innerWidth+.2||a.left<-.2||a.bottom>innerHeight+.2||a.top<-.2)return true
          return nodes.slice(i+1).some(m=>{
            const b=m.getBoundingClientRect()
            return a.right>b.left+.2&&b.right>a.left+.2&&a.top<b.bottom-.2&&b.top<a.bottom-.2
          })
        }).map(n=>n.id||n.tagName)
      })
      assert.deepEqual(bad,[],size.join('×')+' controls or captions overlap at '+t+'s')
    }
  }
  for(const [from,to,text] of sounds().reverse()){
    await seek(to)
    assert.equal(await page.textContent('#sounds span'),'')
    await seek(from)
    assert.equal(await page.textContent('#sounds span'),text)
  }
  await page.keyboard.press('c')
  assert.equal(await page.getAttribute('#cc','aria-pressed'),'false')
  assert.equal(await page.isVisible('#sounds'),false)
  for(const [t,label] of cues){
    await seek(t)
    assert.equal(await page.getAttribute('#screen','aria-label'),label)
  }
  for(const size of [[1280,720],[393,852],[800,450],[320,568]]){
    await resize(...size)
    await seek(55)
    const desk=await thumbnail()
    await seek(55.05)
    const plate=await thumbnail()
    const delta=desk.reduce((s,x,i)=>s+Math.abs(x-plate[i]),0)/desk.length
    assert.ok(Math.max(...desk)>190&&delta<9,'Projector registration at '+size.join('×')+' drifted by '+delta)
    await seek(55.24)
    await page.evaluate(()=>{window.deskUploads=0})
    for(const t of [55.4,55.6,56.4,57.35])await seek(t)
    assert.equal(await page.evaluate(()=>window.deskUploads),1,'A held picture should travel on the same texture')
  }
  await page.keyboard.press('s')
  const notes=page.locator('#notes[open]')
  await notes.waitFor()
  assert.ok(await notes.locator('a[href^="https:"]').count()>=7)
  await page.keyboard.press('Escape')
  await notes.waitFor({state:'detached'})
  await resize(393,852)
  await seek(36.26)
  const whale=await frame()
  await seek(57.34)
  assert.notEqual(await frame(),whale)
  await seek(36.26)
  assert.equal(await frame(),whale,'Image depends on playback order')
  await page.click('#reduce')
  assert.equal(await page.getAttribute('#reduce','aria-pressed'),'true')
  await seek(19)
  const held=await frame()
  await seek(19.17)
  assert.equal(await frame(),held)
  await seek(20.8)
  assert.notEqual(await frame(),held)
  await page.click('#reduce')
  await page.keyboard.press('End')
  await page.waitForSelector('#replay:visible')
  const timed=process.argv.includes('--timing')
  if(timed){
    await resize(1920,1080)
    await page.reload({waitUntil:'domcontentloaded'})
    await page.waitForSelector('#start:not([disabled])')
    await page.evaluate(()=>{
      const rail=document.getElementById('position')
      const marks=window.timing=[]
      function record(){
        const state=document.body.dataset.state
        if(state==='playing')marks.push([+rail.value,performance.now()])
        if(!marks.length||state==='playing')requestAnimationFrame(record)
      }
      requestAnimationFrame(record)
    })
  }
  await page.click(timed?'#start':'#replay')
  await progress()
  if(timed){
    await page.waitForFunction(()=>document.body.dataset.state==='end',null,{timeout:80000})
    const marks=await page.evaluate(()=>window.timing)
    const deltas=marks.slice(1).map(([time,at],i)=>[time,at-marks[i][1]]).sort((a,b)=>a[1]-b[1])
    const ms=p=>deltas[Math.floor((deltas.length-1)*p)][1].toFixed(1)
    console.log('1080p. Median',ms(.5),'ms. p99',ms(.99),'ms. Slowest',ms(1),'ms at',deltas.at(-1)[0],'s')
    assert.ok(marks.at(-1)[0]>duration-.5)
    assert.ok(marks.every(([at],i)=>!i||at>=marks[i-1][0]))
  }else await page.keyboard.press('k')
  assert.deepEqual(errors,[])
  console.log('Offline playback, credits at six sizes, captions, sources, scrubbing, reduced motion and replay passed')
}finally{
  await browser.close()
}
