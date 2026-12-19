// Exercise the actual single-file release with all network access disabled.
// --full runs a complete minute using the media clock. Mute only the test
// browser's output device. Check that the film itself starts with sound.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {portraitSheet,coatSheet} from '../src/september/pose.ts'
import {settled,surfaceTime} from '../src/september/ascent.ts'

const url=pathToFileURL(resolve('AATF-2026-Navier-Stokes.html')).href
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})

// The camera used to dissolve between two incompatible faces. Watch the
// actual draw calls on either side of the old dissolve and while rewinding.
async function checkTurn(){
  const p=await browser.newPage({offline:true,viewport:{width:960,height:540}})
  await p.goto(url+'?capture')
  await p.waitForFunction(()=>typeof window.capture==='function')
  const times=[]
  for(let frame=Math.ceil(surfaceTime*60);frame/60<settled;frame++)times.push(frame/60)
  times.push(settled-.001,settled,33.65)
  const sheets={head:portraitSheet,body:coatSheet}
  const samples=await p.evaluate(({times,sheets})=>{
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
    let sample
    proto.drawImage=function(img,...args){
      for(const [key,{cols,rows,tile}] of Object.entries(sheets)){
        if(img.width===cols*tile&&img.height===rows*tile){
          const [x,y,w,h]=args
          sample[key].push([x/tile+y/tile*cols,w,h,this.globalAlpha])
        }
      }
      return draw.call(this,img,...args)
    }
    try{
      return [...times,...times.slice().reverse()].map(t=>{
        sample={head:[],body:[]}
        window.capture(t)
        return sample
      })
    }finally{proto.drawImage=draw}
  },{times,sheets})
  await p.close()
  assert.deepEqual(samples.slice(times.length).reverse(),samples.slice(0,times.length))
  for(const [key,{cols,rows,tile}] of Object.entries(sheets)){
    let prev=-1
    for(const [i,t] of times.entries()){
      const views=samples[i][key]
      assert.equal(views.length,1,key+' view count at '+t)
      const [index,w,h,alpha]=views[0]
      assert.deepEqual([w,h,alpha],[tile,tile,1])
      assert.ok(Number.isInteger(index)&&index>=prev&&index<cols*rows)
      if(i===0)assert.ok(index<cols*rows/2)
      if(t>=32.54)assert.equal(index,cols*rows-1)
      prev=index
    }
  }
  console.log('Single portrait and coat through the turn and reverse seek passed')
}

async function trial(flat,width,height,full){
  const p=await browser.newPage({offline:true,viewport:{width,height}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.addInitScript(disabled=>{
    const prototype=HTMLCanvasElement.prototype,get=prototype.getContext
    prototype.getContext=function(k,...args){
      if(disabled&&k==='webgl2')return null
      const ctx=get.apply(this,[k,...args])
      if(k==='webgl2'&&ctx)window.gpu=ctx
      return ctx
    }
    window.Audio=class extends Audio{
      constructor(...args){super(...args);window.track=this}
    }
  },flat)
  await p.goto(url)
  await p.waitForFunction(()=>!document.querySelector('#start').disabled&&window.track?.readyState>=2)
  assert.deepEqual(await p.evaluate(()=>[track.paused,track.muted,Math.round(track.duration)]),[true,false,60])
  assert.equal(await p.evaluate(()=>!!window.gpu),!flat)
  await p.evaluate(()=>{
    window.intervals=[]
    let last
    const tick=now=>{
      if(document.body.dataset.state==='playing'&&last&&track.currentTime>0)
        intervals.push([now-last,track.currentTime,Math.abs(track.currentTime-Number(document.querySelector('#position').value))])
      last=now
      if(document.body.dataset.state!=='end')requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  await p.click('#start')
  await p.waitForFunction(()=>!track.paused&&track.currentTime>.28)
  if(full){
    await p.waitForFunction(()=>document.body.dataset.state==='end',null,{timeout:73000})
    const result=await p.evaluate(()=>{
      const stats=[0,5,10.5,16,22,29,34,38,42,46.4,52.2,55.4,60]
      const rate=stats.slice(1).map((end,i)=>{
        const n=intervals.filter(a=>a[1]>stats[i]&&a[1]<=end).length
        return [stats[i],Math.round(n/(end-stats[i]))]
      })
      const dist=key=>intervals.map(a=>a[key]).sort((a,b)=>a-b)
      const p95=key=>dist(key)[Math.floor(.95*intervals.length)]
      const slowest=intervals.reduce((a,b)=>a[0]>b[0]?a:b)
      return {rate,p95:p95(0),slowest,sync:p95(2),sound:!track.muted,paused:track.paused,
        duration:track.duration,time:track.currentTime,rail:Number(document.querySelector('#position').value)}
    })
    console.log('Offline performance',JSON.stringify(result))
    // The player pauses at the last frame. AAC padding can make that
    // precede the native 'ended' event by a fraction of a video frame.
    assert.ok(result.sound&&result.paused)
    assert.equal(result.rail,60)
    assert.ok(Math.abs(result.duration-result.time)<1/30)
    assert.ok(result.sync<.14)
    await p.click('#replay')
    await p.waitForFunction(()=>!track.paused&&track.currentTime>0&&track.currentTime<1)
  }
  await p.click('#screen')
  assert.equal(await p.evaluate(()=>track.paused),true)
  for(const t of [18.48,28.99,29.82,30.54,31.27,33.35,39.52,50.87,58.36,2.07,38.63]){
    await p.evaluate(t=>{
      const el=document.querySelector('#position')
      el.value=t;el.dispatchEvent(new Event('input'))
    },t)
    await p.waitForFunction(t=>!track.seeking&&Math.abs(track.currentTime-t)<.09,t)
    assert.ok(await p.evaluate(()=>document.querySelector('#caption').textContent.length>14))
  }
  await p.click('#info')
  await p.waitForSelector('dialog[open]')
  await p.click('#close')
  await p.click('#reduce')
  assert.equal(await p.getAttribute('#reduce','aria-pressed'),'true')
  await p.setViewportSize({width:height,height:width})
  await p.waitForFunction(()=>document.querySelector('#screen').width===innerWidth)
  if(!flat){
    await p.evaluate(()=>gpu.getExtension('WEBGL_lose_context').loseContext())
    await p.waitForFunction(()=>gpu.isContextLost())
    await p.waitForTimeout(230)
  }
  await p.click('#reduce')
  await p.click('#sound')
  assert.equal(await p.evaluate(()=>track.muted),true)
  await p.click('#sound')
  await p.click('#play')
  await p.waitForFunction(()=>track.currentTime>39&&!track.paused)
  assert.equal(await p.evaluate(()=>track.muted||!!track.error),false)
  await p.click('#screen')
  assert.deepEqual(errors,[])
  console.log(flat?'Canvas':'WebGL plus context loss',width,height,'passed')
  await p.close()
}
try{
  await trial(false,1440,810,process.argv.includes('--full'))
  await trial(true,390,844,false)
  await checkTurn()
}finally{
  await browser.close()
}
