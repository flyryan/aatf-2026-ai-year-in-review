// Run after preview.mjs. All navigation stays local. Disconnect output
// before any document script runs, in addition to muting headless Chrome.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium, webkit} from 'playwright'
import {sequence} from '../../src/windmill/replay.ts'
import {guided, guideDuration, guideStops} from '../../src/windmill/guide.ts'
import {CUP, MILL, neighbors} from '../../src/windmill/puzzle.ts'

const out = resolve('working/qa/windmill')
const url = pathToFileURL(out+'/Windmill.html').href
const errors = []
const axe = resolve('working/qa/access/node_modules/axe-core/axe.min.js')
const engine = process.env.ENGINE ?? 'chrome'
const browser = engine === 'webkit' ? await webkit.launch({headless:true}) :
  await chromium.launch({headless:true,channel:'chrome',args:['--mute-audio']})

async function open(width,height,reduced = false) {
  const p = await browser.newPage({offline:true,hasTouch:true,viewport:{width,height},
    reducedMotion:reduced ? 'reduce' : 'no-preference'})
  p.on('pageerror',e => errors.push(e.message))
  p.on('requestfailed',r => errors.push(r.url().slice(0,100)))
  p.setDefaultTimeout(3600)
  await p.addInitScript(() => {
    window.audioLog = {contexts:0, starts:[], stops:0, detached:0, disconnected:0}
    const Base = window.AudioContext
    window.AudioContext = class extends Base {
      constructor(...args) {super(...args); window.audioLog.contexts++}
      createBufferSource() {
        const v = super.createBufferSource()
        const start = v.start.bind(v), stop = v.stop.bind(v), disconnect = v.disconnect.bind(v)
        v.connect = () => {window.audioLog.detached++}
        v.start = (t,offset=0) => {
          window.audioLog.starts.push({t,offset,length:v.buffer.duration,now:v.context.currentTime})
          start(t,offset)
        }
        v.stop = (...args) => {window.audioLog.stops++;stop(...args)}
        v.disconnect = () => {window.audioLog.disconnected++;disconnect()}
        return v
      }
    }
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function(target,...args) {
      if (target === this.context.destination) throw new Error('QA must stay silent')
      return connect.call(this,target,...args)
    }
  })
  await p.goto(url)
  await p.locator('#game[aria-busy=false]').waitFor()
  await p.evaluate(() => document.fonts.ready)
  assert.equal((await audio(p)).contexts,0)
  return p
}
const audio = p => p.evaluate(() => window.audioLog)
const shot = (p,name) => p.screenshot({path:out+'/'+name+(engine === 'webkit' ? '-webkit' : '')+'.jpg',quality:92})
const target = (p,i) => p.locator('[data-place="'+i+'"]')
const click = (p,id) => p.locator('#'+id).click()
async function audit(p) {
  if (engine !== 'chrome' || !existsSync(axe)) return
  if (!await p.evaluate(() => typeof axe !== 'undefined')) await p.addScriptTag({path:axe})
  const issues = await p.evaluate(async () => (await axe.run(document,
    {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','best-practice']}})).violations
    .map(issue => [issue.id,issue.nodes.map(node => [node.target,node.failureSummary])]))
  assert.deepEqual(issues,[])
}
async function layout(p,width,height) {
  await p.setViewportSize({width,height})
  await p.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))))
  const issues = await p.evaluate(() => {
    const issues = []
    if (document.documentElement.scrollWidth > innerWidth) issues.push('horizontal overflow')
    if (document.documentElement.scrollHeight > innerHeight + 1) issues.push('vertical overflow')
    for (const el of document.querySelectorAll('button:not([hidden]), select')) {
      const {left,top,width,height,right,bottom} = el.getBoundingClientRect()
      if (!width) continue
      const name = el.id || el.dataset.place || 'bell'
      if (width < 43.9 || height < 43.9) issues.push(name+' undersized')
      if (right > innerWidth+1 || left < -1 || top < -1 || bottom > innerHeight+1) issues.push(name+' clipped')
      const hit = document.elementFromPoint(left+width/2,top+height/2)
      if (!el.contains(hit)) issues.push(name+' covered by '+hit?.id)
    }
    return issues
  })
  assert.deepEqual(issues,[],width+'×'+height+' '+issues.join(', '))
}
async function touchAndKeyboard() {
  const p = await open(390,844,true)
  await click(p,'gameSound')
  await audit(p)
  for (const [w,h] of [[1280,720],[1440,900],[2560,1080],[1024,768],[844,390],[568,320],
    [768,1024],[820,780],[600,560],[320,568],[360,640],[390,844]]) {
    await layout(p,w,h)
    if ([1280,390,320,568,820].includes(w)) await shot(p,'ready-'+w)
  }
  await target(p,MILL).tap()
  assert.equal(await p.locator('#count').textContent(),'0 moves')
  for (const [i,step] of sequence.entries()) {
    await click(p,'hint')
    const at = step.move === 'turn' || step.before.at === CUP ? step.before.at : step.move
    assert.equal(await p.locator('.suggested').getAttribute('data-place'),String(at))
    await target(p,at).tap()
    assert.equal(await p.locator('#count').textContent(),(i+1)+(i ? ' moves' : ' move'))
    if ([0,6,10,16,23].includes(i)) await shot(p,'phone-'+(i+1))
    if (i === 6) {
      await click(p,'reset')
      assert.equal(await p.locator('#count').textContent(),'0 moves')
      await click(p,'undo')
      assert.equal(await p.locator('#count').textContent(),'7 moves')
    }
  }
  assert.match(await p.locator('#playStatus').innerText(),/shortest/)
  assert.equal((await audio(p)).contexts,0)
  await audit(p)
  await click(p,'undo')
  await click(p,'watch')
  for (const [width,height] of [[390,844],[320,568],[820,780],[568,320],[1280,720]]) {
    await layout(p,width,height)
    await p.locator('#seek').evaluate(el => {
      el.value='2.52'; el.dispatchEvent(new Event('input'))
    })
    if ([320,390,568].includes(width)) await shot(p,'guide-'+width)
  }
  await p.locator('#stop').selectOption({label:'First bell'})
  assert.equal(await p.locator('#step').innerText(),'11 / 24')
  await click(p,'prev')
  assert.equal(await p.locator('#step').innerText(),'10 / 24')
  assert.equal(await p.locator('#stop').inputValue(),'')
  await click(p,'advance')
  await p.waitForFunction(() => document.querySelector('#mode').textContent === 'Paused')
  assert.equal(await p.locator('#step').innerText(),'11 / 24')
  assert.equal(await p.locator('#stop option:checked').innerText(),'First bell')
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('#count').textContent(),'23 moves')
  await click(p,'reset')
  await target(p,CUP).focus()
  for (const step of sequence) {
    const i = step.before.at
    const key = i === CUP || step.move === 'turn' ? 'Space' : step.move === MILL ? 'ArrowRight' :
      ['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][neighbors[i].indexOf(step.move)]
    await p.keyboard.press(key)
  }
  assert.match(await p.locator('#playStatus').innerText(),/shortest/)
  await p.keyboard.press('u')
  assert.equal(await p.locator('#count').textContent(),'23 moves')
  assert.equal(await p.evaluate(() => document.activeElement.dataset.place),'2')
  await p.close()
  console.log('Passed mobile touch, keyboard, undo, hints, 12 layouts and replay controls')
}
async function playback() {
  const p = await open(1280,720)
  await target(p,CUP).click()
  await p.waitForFunction(() => !document.querySelector('#hint').disabled)
  assert.equal((await audio(p)).starts.length,1)
  await target(p,6).click()
  await target(p,6).click()
  await p.waitForFunction(() => document.querySelector('#count').textContent === '3 moves')
  await click(p,'undo')
  assert.equal(await p.locator('#count').textContent(),'2 moves')
  await click(p,'watch')
  await audit(p)
  assert.equal(await p.locator('#step').textContent(),'0 / 24')
  const prior = (await audio(p)).starts.length
  for (const stop of guideStops) {
    await p.locator('#stop').selectOption({label:stop.name})
    assert.equal(await p.locator('#step').innerText(),stop.moves+' / 24')
    if ([1,11,17,24].includes(stop.moves)) await shot(p,'stop-'+stop.moves)
  }
  const seek = t => p.locator('#seek').evaluate((el,t) => {
    el.value=t; el.dispatchEvent(new Event('input'))
  },t)
  // Copy before reading the pixels so the board stays on the playback
  // renderer. Allow only tiny WebKit edge rounding differences.
  await p.locator('canvas').evaluate(el => {
    const copy = document.createElement('canvas')
    copy.width = el.width
    copy.height = el.height
    const c = copy.getContext('2d',{willReadFrequently:true})
    const pixels = () => {
      c.drawImage(el,0,0)
      return c.getImageData(0,0,copy.width,copy.height).data
    }
    let before
    window.remember = () => {before = pixels()}
    window.delta = () => {
      const after = pixels()
      let changed = 0, peak = 0
      for (let i=0; i<after.length; i++) {
        const d = Math.abs(before[i] - after[i])
        if (d) {changed++; peak = Math.max(d,peak)}
      }
      return {changed,peak}
    }
  })
  const remember = () => p.evaluate(() => window.remember())
  const delta = () => p.evaluate(() => window.delta())
  async function unchanged(label) {
    const {changed,peak} = await delta()
    assert.ok(!changed || (engine === 'webkit' && peak <= 2 && changed <= 16),
      label + ': ' + changed + ' changed channels, max difference ' + peak)
  }
  for (const t of [0,.35,2.61,5.67,10.44,12.18,14.83,16.69,22.76,26.11,34.91,38.57]) {
    await seek(t)
    await remember()
    await seek(guideDuration)
    await seek(t)
    await unchanged('unstable replay at '+t)
  }
  for (const i of [0,1,2,10,23]) {
    const {cue,begin} = guided[i]
    await seek(cue)
    await remember()
    await seek(cue+.7*(begin-cue))
    assert.ok((await delta()).changed > 1000,'no visible pre-tap cue at move '+(i+1))
    await shot(p,'tap-'+(i+1))
    await seek(begin)
    await unchanged('board moved during the cue at move '+(i+1))
  }
  assert.equal((await audio(p)).starts.length,prior)
  await seek(0)
  await click(p,'advance')
  await p.waitForFunction(() => document.querySelector('#mode').textContent === 'Paused')
  assert.equal(await p.locator('#step').innerText(),'1 / 24')
  assert.equal((await audio(p)).starts.length,prior+1)
  const launch = (await audio(p)).starts[prior]
  assert.ok(Math.abs(launch.t - launch.now - guided[0].begin)<.12)
  await seek(guided[0].begin+.22)
  await click(p,'toggle')
  const active = await audio(p)
  assert.ok(Math.abs(active.starts[prior+1].offset-.22)<.001)
  assert.equal(active.starts.length,prior+25)
  assert.equal(active.starts.length,active.detached)
  const first = active.starts[prior+1]
  for (const [i,s] of guided.entries()) {
    const expected = Math.max(0,s.begin-guided[0].begin-.22)
    assert.ok(Math.abs(active.starts[prior+1+i].t-first.t-expected)<.001)
  }
  await click(p,'gameSound')
  const muted = await audio(p)
  assert.ok(muted.disconnected >= muted.starts.length)
  await click(p,'gameSound')
  assert.ok((await audio(p)).starts.length > muted.starts.length)
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.equal(await p.locator('#mode').innerText(),'Paused')
  const afterBlur = await audio(p)
  assert.equal(afterBlur.starts.length,afterBlur.disconnected)
  await click(p,'toggle')
  await seek(8.23)
  const afterSeek = await audio(p)
  assert.equal(afterSeek.starts.length,afterSeek.disconnected)
  await click(p,'gameSound')
  await seek(0)
  await p.evaluate(() => {
    window.framesAt=[]
    function record(t) {
      window.framesAt.push(t)
      if (document.querySelector('#mode').textContent !== 'Finished') requestAnimationFrame(record)
    }
    requestAnimationFrame(record)
  })
  await click(p,'toggle')
  await p.waitForFunction(() => document.querySelector('#mode').textContent === 'Finished',undefined,{timeout:45000})
  assert.equal(await p.locator('#step').textContent(),'24 / 24')
  assert.equal((await audio(p)).starts.length,afterSeek.starts.length)
  const frames = await p.evaluate(() => window.framesAt)
  const jumps = frames.slice(1).map((t,i) => t - frames[i]).sort((a,b)=>a-b)
  console.log('Replay frames',frames.length,'over',Math.round(frames.at(-1)-frames[0]),'ms, p95 frame interval',jumps[Math.floor(.95*jumps.length)].toFixed(2),'ms')
  await click(p,'back')
  assert.equal(await p.locator('#count').textContent(),'2 moves')
  await p.close()
  console.log('Passed full replay, pixel comparison after seeking, pause, blur, mute, scheduling and cancellation')
}
try {
  await Promise.all([touchAndKeyboard(),playback()])
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
