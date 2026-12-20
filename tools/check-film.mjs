// Exercise the actual player in headless Chrome. Silence the device only.
// Keep sound enabled in the film so a missing gesture or track fails the test.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from '@playwright/test'
import interview from '../art/october/numberphile.json' with {type:'json'}
import october from '../art/october/cues.json' with {type:'json'}
import {lead} from './previously-film.mjs'

const url=process.argv[2]||pathToFileURL('AATF-2026-Film.html').href
const source=readFileSync((process.env.REVIEW_OUTPUT||'working/overture/site')+'/index.html','utf8')
const duration=Number(source.match(/id="position"[^>]+max="(\d+)"/)?.[1])
const starts=[...source.matchAll(/data-jump="(\d+)" aria-label="Play from (\w+)"/g)].map(m=>[Number(m[1]),m[2]])
assert.ok(duration>=705&&starts[0][0]===lead+52)
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']})
try{
  const page=await browser.newPage({viewport:{width:1060,height:636},offline:url.startsWith('file:')})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message.slice(0,160)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)})
  await page.addInitScript(()=>{
    const create=document.createElement
    document.createElement=function(...args){
      const node=create.apply(this,args)
      if(node instanceof HTMLVideoElement)window.interview=node
      return node
    }
    const Audio=window.Audio
    window.Audio=class extends Audio{constructor(...args){super(...args);window.track=this}}
  })
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000})
  await page.waitForFunction(()=>!document.querySelector('#start').disabled&&window.track?.readyState>0,null,{timeout:90000})
  await page.evaluate(()=>document.fonts.ready)
  const initial=await page.evaluate(()=>[track.paused,track.muted,track.currentTime,track.duration])
  assert.deepEqual(initial.slice(0,3),[true,false,0])
  assert.ok(Math.abs(initial[3]-duration)<.04)
  if(!url.startsWith('file:')){
    const early=await page.evaluate(()=>performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname))
    assert.equal(early.some(p=>/\/(january|may|august|september|october)\//.test(p)),false)
  }
  for(const [width,height] of [[320,568],[390,844],[418,900],[768,1024],[844,390],[1280,720],[1440,900]]){
    await page.setViewportSize({width,height})
    const bad=await page.evaluate(()=>{
      const elements=[...document.querySelectorAll('#poster button,#modes button,#poster h1,.brand,.credit')]
      return elements.flatMap((el,i)=>{
        const a=el.getBoundingClientRect()
        if(el.tagName==='BUTTON'&&(a.width<43.98||a.height<43.98||!el.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2))))return [el.id||el.textContent]
        if(a.x<-.5||a.y<-.5||a.right>innerWidth+.5||a.bottom>innerHeight+.5)return [el.id||el.textContent]
        return elements.slice(i+1).filter(other=>{
          const b=other.getBoundingClientRect()
          return Math.min(a.right,b.right)>Math.max(a.left,b.left)+.5&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+.5
        }).map(other=>(el.id||el.textContent)+' overlaps '+(other.id||other.textContent))
      })
    })
    assert.deepEqual(bad,[],width+'x'+height+' '+bad.join(', '))
  }
  await page.setViewportSize({width:950,height:550})
  const play=async selector=>{
    await page.locator(selector).click()
    await page.waitForFunction(()=>!track.paused&&!track.seeking&&track.currentTime>.12&&!track.muted)
    await page.keyboard.press('k')
    await page.waitForFunction(()=>document.body.dataset.state==='paused')
  }
  const seek=async t=>{
    await page.evaluate(time=>{
      const position=document.querySelector('#position')
      position.value=String(time);position.dispatchEvent(new Event('input'))
    },t)
    await page.waitForFunction(()=>!track.seeking&&!document.querySelector('#screen').hasAttribute('aria-busy'))
    const [at,text]=await page.evaluate(()=>[track.currentTime,document.querySelector('#caption').textContent])
    assert.ok(Math.abs(at-t)<.05,t+' seek failed at '+at)
    assert.ok(text.length>0)
    return text
  }
  await play('#start')
  for(const [t,match] of [[.5,/2027/],[3,/Previously/],[17,/faster/],[24,/notebook/],[30,/pencil/],[41,/Boris/],[43.8,/turns/],[44.8,/five/],[59,/10,000/]]){
    assert.match(await seek(t),match)
  }
  for(const [t,name] of starts){
    await seek(t+.1)
    await page.keyboard.press('s')
    await page.locator('#notes').waitFor({state:'visible'})
    assert.equal(await page.locator('#month').inputValue(),String(t),name)
    assert.ok(await page.locator('[data-sources="'+t+'"]').isVisible())
    await page.locator('#close').click()
  }
  // Exercise a direct jump into the interview, natural playback, a paused
  // backwards seek and leaving the shot, including the rewind's offset.
  if(starts.some(([,name])=>name==='October')){
    const start=lead+october.start+october.shots.find(s=>s.id==='tao').start+interview.lead
    const text=await seek(start+2)
    assert.match(text,/Terence Tao.*Numberphile/)
    await page.waitForFunction(()=>window.interview?.readyState>=2&&!interview.seeking&&Math.abs(interview.currentTime-2)<.05)
    const info=await page.evaluate(()=>[interview.paused,interview.playsInline,interview.muted,interview.duration])
    assert.deepEqual(info,[true,true,true,interview.frames/interview.fps])
    await page.keyboard.press('k')
    await page.waitForFunction(t=>track.currentTime>t+2.7&&!track.paused&&!interview.paused&&
      !interview.seeking&&Math.abs(track.currentTime-t-interview.currentTime)<.1,start)
    await page.keyboard.press('k')
    await page.waitForFunction(()=>track.paused&&interview.paused)
    await seek(start+.32)
    await page.waitForFunction(()=>interview.paused&&!interview.seeking&&Math.abs(interview.currentTime-.32)<.05)
  }
  await seek(duration)
  await page.locator('#challenge').click()
  await page.locator('#playroom').waitFor({state:'visible'})
  await page.locator('#wheels [data-place="9"]').click()
  await page.locator('#returnFilm').click()
  await play('#replay')
  assert.ok(await page.evaluate(()=>track.currentTime<3))
  assert.deepEqual(errors,[])
  console.log('Passed',duration+'s',starts.length,'chapters, Sources, game and replay.')
}finally{await browser.close()}
