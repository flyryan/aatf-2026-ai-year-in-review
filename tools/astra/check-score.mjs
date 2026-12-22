// Check the listening copy offline. Observe the native playback graph
// rather than relying on a moving playhead to infer that a fader works.
import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
import {pathToFileURL} from 'node:url'
import {program} from '../../src/astra/score/program.ts'
import {duration} from '../../src/astra/cues.ts'

const other=process.argv.includes('--webkit')
const browser=other?await webkit.launch():await chromium.launch({
  channel:process.env.ASTRA_BROWSER||'chrome',
  args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio',...(process.platform==='darwin'?['--enable-features=Metal']:[])]
})
try{
  const page=await browser.newPage({offline:true,reducedMotion:'no-preference',viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,72))})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  page.setDefaultTimeout(12000)
  await page.addInitScript(()=>{
    const state=window.audit={starts:[],board:[]}
    const Native=window.AudioContext
    window.AudioContext=class extends Native{
      constructor(options){
        super(options)
        state.audio=this
        // Keep native rendering running while silencing the test machine.
        const mute=super.createGain()
        mute.gain.value=0;mute.connect(this.destination)
        state.quiet=mute
      }
      createGain(){
        const gain=super.createGain()
        const connect=gain.connect.bind(gain)
        gain.connect=node=>{
          if(node!==this.destination)return connect(node)
          state.board.push(gain)
          return connect(state.quiet)
        }
        return gain
      }
      createBufferSource(){
        const source=super.createBufferSource()
        const start=source.start.bind(source)
        source.start=(...args)=>{
          const b=source.buffer
          let ends=0
          for(let i=0;i<b.numberOfChannels;i++){
            const x=b.getChannelData(i)
            ends+=Math.abs(x[0])+Math.abs(x.at(-1))
          }
          state.starts.push({args,n:b.length,rate:b.sampleRate,loop:source.loop,ends})
          return start(...args)
        }
        return source
      }
    }
  })
  const seek=t=>page.evaluate(t=>{
    const s=document.getElementById('position')
    s.value=String(t);s.dispatchEvent(new Event('input'))
  },t)
  const at=()=>page.evaluate(()=>+document.getElementById('position').value)
  const key=k=>page.keyboard.press(k)
  const levels=g=>page.waitForFunction(target=>
    window.audit.board.length===2&&window.audit.board.every((v,i)=>Math.abs(v.gain.value-target[i])<.005),g)
  await page.goto(pathToFileURL('AATF-2026-Astra-Score.html').href,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!document.getElementById('play').disabled||document.getElementById('message').textContent.includes('Reload'))
  assert.deepEqual(errors,[])
  assert.equal(await page.textContent('#message'),'')
  assert.equal(await page.locator('#passages button').count(),program.length)
  const note=()=>page.textContent('#note')
  const frames=[[320,568],[375,667],[390,844],[480,320],[568,320],[667,375],[844,390],[930,430],[1024,550],[1000,600],[1120,625],[768,1024],[940,595],[1080,720],[1440,900],[1920,1080],[1280,720]]
  for(const [width,height] of frames){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
    const {spill,overlap,below,score}=await page.evaluate(()=>{
      const box=document.documentElement
      const play=document.getElementById('play')
      const elements=[...document.querySelectorAll('.controls button,fieldset label,#passages button,time,.length,#info')]
      const overlap=elements.filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+1)
        .map(x=>x.id||x.textContent.trim().slice(-18))
      const score=document.getElementById('score').getBoundingClientRect()
      return {spill:box.scrollWidth-innerWidth,overlap,below:play.getBoundingClientRect().bottom-innerHeight,
        score:score.bottom-innerHeight}
    })
    assert.ok(spill<1.5,'Horizontal overflow at '+width)
    assert.ok(below<1.5,'Play below fold at '+width)
    if(width>height)assert.ok(score<1.5,'Score below fold at '+width+' by '+score+' px')
    assert.deepEqual(overlap,[],'Check controls at '+width)
  }
  await page.click('#picture')
  await page.waitForFunction(()=>+document.getElementById('position').value>.12)
  await levels([1,1])
  const before=await at()
  await key('3');await levels([0,1]);assert.equal(await note(),program[0].city)
  await page.click('[value=music]+span');await levels([1,0])
  await key('1');await levels([1,1])
  assert.ok((await at())>before)
  assert.equal(await page.evaluate(()=>window.audit.starts.length),2,'Solo restarted the tape')
  await key('k')
  const still=await at()
  await seek(50.5)
  assert.equal(await note(),program[5].all)
  await key('l')
  await key('k')
  await page.waitForFunction(()=>+document.getElementById('position').value<46)
  assert.ok((await at())>=program[5].start,'Escaped the passage')
  await key('k')
  assert.ok(still>before)
  assert.equal(await page.getAttribute('#restart','aria-label'),'Restart passage')
  await seek(48.6)
  await page.click('#restart')
  await page.waitForFunction(t=>+document.getElementById('position').value>t+.04,program[5].start)
  await key('k')
  assert.ok((await at())<program[5].start+1)
  assert.equal(await page.getAttribute('#loop','aria-pressed'),'true')
  await key('l')
  for(const [i,p] of program.entries()){
    await page.locator('#passages button').nth(i).click()
    await page.waitForFunction(start=>+document.getElementById('position').value>start+.05,p.start)
    await key('k')
    assert.ok((await at())<p.start+1.25)
    assert.equal(await note(),p.all)
    await key('2');await levels([1,0]);assert.equal(await note(),p.music)
    await key('3');await levels([0,1]);assert.equal(await note(),p.city)
    await key('1')
  }
  await seek(22)
  await key('k')
  await page.waitForFunction(()=>+document.getElementById('position').value>22.16)
  await page.click('#info')
  const frozen=await at()
  assert.equal(await page.getAttribute('#play','aria-label'),'Play')
  await page.locator('dialog[open]').waitFor()
  const sources=await page.locator('dialog a').evaluateAll(a=>a.map(v=>v.href))
  assert.ok(sources.includes('https://github.com/thepok/epic-choir'))
  assert.ok(sources.includes('https://creativecommons.org/licenses/by/4.0/'))
  assert.ok(sources.includes('https://doi.org/10.5281/zenodo.1442513'))
  assert.equal(await at(),frozen)
  await key('Escape')
  await page.locator('dialog').waitFor({state:'hidden'})
  await page.waitForFunction(t=>+document.getElementById('position').value>t+.05,frozen)
  await key('k')
  assert.ok((await at())<frozen+1)
  await seek(duration-.27)
  await key('k')
  await page.waitForFunction(end=>+document.getElementById('position').value===end,duration)
  await page.click('#play')
  await page.waitForFunction(()=>+document.getElementById('position').value<1)
  await key('k')
  const starts=await page.evaluate(()=>window.audit.starts)
  for(let i=0;i<starts.length;i+=2){
    const take=starts[i]
    assert.deepEqual(take,starts[i+1])
    assert.equal(take.n,Math.round((take.loop?program[5].stop-program[5].start:duration)*take.rate))
    assert.equal(take.ends,0)
  }
  assert.ok(starts.some(s=>s.loop))
  assert.deepEqual(errors,[])
  console.log(other?'WebKit':'Chrome',frames.length+' layouts, 7 passages, solo switching, paired sample starts, repeat, restart and credits passed')
}finally{
  await browser.close()
}
