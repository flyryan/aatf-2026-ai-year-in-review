// Run after npm run riemann. No server or network is needed for playback.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium,webkit} from '@playwright/test'
import interview from '../art/riemann/numberphile.json' with {type:'json'}
import edit from '../art/riemann/edit.json' with {type:'json'}

const safari=process.argv.includes('--webkit')
const canvas=process.argv.includes('--canvas')
const browser=await (safari?webkit:chromium).launch(safari?{}:{
  channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']
})
const errors=[]
try{
  const page=await browser.newPage({offline:true,hasTouch:safari,isMobile:safari,viewport:{width:1280,height:720}})
  page.on('pageerror',e=>errors.push(e.message.slice(0,168)))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,168))})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,168))})
  await page.addInitScript(forceCanvas=>{
    const create=document.createElement
    document.createElement=function(...args){
      const node=create.apply(this,args)
      if(node instanceof HTMLVideoElement)window.interview=node
      return node
    }
    const Audio=window.Audio
    window.Audio=class extends Audio{constructor(...a){super(...a);window.music=this}}
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      if(type==='webgl2'&&forceCanvas){window.fallback=true;return null}
      return get.call(this,type,...args)
    }
  },canvas)
  await page.goto(pathToFileURL('AATF-2026-Riemann.html').href+'?capture=1')
  await page.waitForFunction(()=>window.capture&&window.music?.readyState>0&&!document.querySelector('#start').disabled)
  await page.evaluate(()=>document.fonts.ready)
  const duration=await page.evaluate(()=>music.duration)
  assert.ok(Math.abs(duration-edit.duration)<.05)
  // Measure actual contrast against the paper just before the first
  // glyph is drawn. A global crossfade can erase the entire sentence.
  await page.evaluate(async settled=>{
    const canvas=document.querySelector('#screen'),c=canvas.getContext('2d')
    const {fill,stroke,ellipse}=c
    const paths=new Map()
    let recording=false,seen=0,paper,flakes
    c.ellipse=function(...args){
      if(flakes)flakes.push(...args)
      return ellipse.apply(this,args)
    }
    const pixels=()=>c.getImageData(0,0,canvas.width,canvas.height).data
    c.fill=function(path){
      if(path instanceof Path2D){
        const m=this.getTransform()
        const pose=[m.a,m.b,m.c,m.d,m.e,m.f].join(',')
        if(recording)paths.set(path,pose)
        if(paths.has(path)){
          if(paths.get(path)!==pose)throw Error('Camera moved during the fade')
          if(this.shadowBlur||this.shadowOffsetX||this.shadowOffsetY)throw Error('Shadow on the quote')
          if(seen===0)paper=pixels()
          seen++
        }
      }
      return fill.apply(this,arguments)
    }
    c.stroke=function(path){
      if(paths.has(path))throw Error('Outline on the quote')
      return stroke.apply(this,arguments)
    }
    try{
      for(const [w,h] of [[960,540],[390,844]]){
        paths.clear()
        recording=true
        await window.capture(settled+.25,w,h)
        recording=false
        if(paths.size!==6)throw Error('Missing words on black')
        const reference=pixels(),cores=[]
        for(let i=1;i<reference.length;i+=4)if(reference[i]>160)cores.push(i)
        if(cores.length<200)throw Error('Missing reference text')
        let last=0,midway
        for(const dt of [-4.75,...Array.from({length:43},(_,i)=>(i-42)/12),1,2.15]){
          const t=settled+dt
          seen=0
          flakes=dt===-1.75?[]:null
          await window.capture(t,w,h)
          if(seen!==6)throw Error('Missing text at '+t)
          const ink=pixels()
          let pale=0,white=0
          for(const i of cores){
            const delta=(ink[i]-paper[i])/reference[i]
            if(Math.abs(delta)<.32)pale++
            if(delta>0)white++
          }
          if(pale>cores.length*.045)throw Error('Type washed out at '+t)
          if(white<last||dt<=-3.5&&white||dt>=0&&white!==cores.length)
            throw Error('Ink changed direction at '+t)
          if(dt===-1.75){
            // The post is gone. Dust has travelled beyond the paper's
            // original left edge, clear of both the page and the type.
            const left=w/2-(w>h?h*696/900:w*.846)/2
            let dust=0
            for(let y=0;y<h;y++)for(let x=0;x<left-2;x++)if(ink[4*(w*y+x)]>16)dust++
            if(dust<12)throw Error('Paper disappeared without scattering')
            if(flakes.length<700)throw Error('Missing detached pieces')
            midway=flakes
          }
          if(dt===0&&paper.some((v,i)=>i%4!==3&&v>0))throw Error('Debris on the isolated quote')
          last=white
        }
        // Rebuild from cold and compare every drifting piece, including
        // its rotation, without depending on browser antialiasing.
        flakes=[]
        await window.capture(settled-1.75,w,h)
        if(flakes.length!==midway.length||flakes.some((v,i)=>Math.abs(v-midway[i])>1e-6))
          throw Error('Particles jumped on a reverse seek')
      }
    }finally{c.fill=fill;c.stroke=stroke;c.ellipse=ellipse}
  },edit.hold.at)
  // Read the actual text painted on either side of the blackout.
  // Reverse the order on phones to force cold seeks in both directions.
  await page.evaluate(async ({cuts,switchOff})=>{
    const c=document.querySelector('#screen').getContext('2d')
    const draw=c.fillText,words=[]
    c.fillText=function(word){
      if(this.globalAlpha>.95)words.push(word)
      return draw.apply(this,arguments)
    }
    try{
      const stops=[
        [cuts.quasi+4,/quasi-Riemann hypothesis.*still open/],
        [switchOff-.08,/Terence Tao.*Numberphile.*Who knows/],
        [cuts.black+.25,/^$/],
        [cuts.later+.8,/^36 days later…$/],
        [cuts.post-1/60,/^36 days later…$/],
        [cuts.post+.55,/36 days later….*Scott Armstrong/],
        [cuts.ideas+1,/Anthropic mathematician Levent Alpöge spent six weeks.*prove it$/],
        [cuts.join-1,/trying to prove it with Claude\./],
        [cuts.duet+1,/^He combined two ideas from a simpler problem\.$/],
        [cuts.duet+3.5,/Then Claude pulled ahead\./],
        [cuts.question+2.32,/Jack Thorne.*ten years/]
      ]
      for(const [w,h] of [[960,540],[390,844]]){
        for(const [time,pattern] of w>h?stops:stops.slice().reverse()){
          words.length=0
          await window.capture(time,w,h)
          const line=words.join(' ')
          if(!pattern.test(line)||/24 years|12 months|60 days/.test(line))throw Error('Unexpected caption at '+time+' in '+w+'×'+h+': '+line)
        }
      }
    }finally{c.fillText=draw}
  },edit)
  // Count gold outside the moving armillary rings. The burst must also
  // appear on a direct seek, then vanish again when scrubbing backwards.
  await page.evaluate(async at=>{
    const c=document.querySelector('#screen').getContext('2d')
    const draw=c.drawImage
    let dial
    c.drawImage=function(image,x,y,w,h){
      if(x===-372&&y===-372&&w===744&&h===744)dial=this.getTransform()
      return draw.apply(this,arguments)
    }
    try{
      for(const [w,h] of [[960,540],[390,844]]){
        const measure=async delta=>{
          dial=null
          await window.capture(at+delta,w,h)
          if(!dial)throw Error('Missing dial on seek')
          const k=Math.hypot(dial.c,dial.d)
          const pixels=c.getImageData(0,0,w,h).data
          let gold=0
          for(let y=Math.ceil(h*(w>h?.37:.25));y<h;y++)for(let x=0;x<w;x++){
            const r2=((x-dial.e)**2+(y-dial.f)**2)/(k*k)
            if(r2<535**2||r2>850**2)continue
            const i=4*(y*w+x)
            if(pixels[i]>148&&pixels[i]-pixels[i+2]>20)gold++
          }
          return gold
        }
        const after=await measure(.98),before=await measure(-1/60),peak=await measure(.18)
        if(peak<Math.max(before,after)*2+120)throw Error('Missing burst behind dial at '+w+'×'+h+' '+[before,peak,after])
        if(await measure(-1/60)!==before)throw Error('Residual sparks before the catch')
      }
    }finally{c.drawImage=draw}
  },edit.cuts.join)
  // The camera must not jump backwards from the poster to the opening.
  // Compare only the far bank and water clear of the caption gradient.
  await page.evaluate(async()=>{
    const screen=document.querySelector('#screen')
    const {width,height}=screen
    const c=screen.getContext('2d',{alpha:false})
    for(const [w,h] of [[640,360],[384,816]]){
      const x=w>h?Math.round(.7*w):0,y=w>h?0:Math.round(.66*h)
      const bank=()=>c.getImageData(x,y,w-x,h-y).data
      for(const reduced of [false,true]){
        await window.capture(-1,w,h,reduced)
        const a=bank()
        await window.capture(0,w,h,reduced)
        const b=bank()
        let error=0
        for(let i=0;i<a.length;i++)error+=Math.abs(a[i]-b[i])
        if(error/a.length>.25)throw Error('Camera jump on Play at '+w+'×'+h+', reduced motion '+reduced)
      }
    }
    await window.capture(-1,width,height)
  })
  for(const [width,height] of [[320,568],[390,844],[840,390],[768,1024],[1024,825],[1280,720]]){
    await page.setViewportSize({width,height})
    const overlaps=await page.evaluate(()=>{
      const boxes=[...document.querySelectorAll('#poster .brand,#poster .chapter,#poster h1,#poster .credit,#start,#modes button')]
      const bad=[]
      for(const [i,box] of boxes.entries()){
        const a=box.getBoundingClientRect()
        const name=box.id||box.className||box.tagName
        if(a.x<-.5||a.y<-.5||a.right>innerWidth+.5||a.bottom>innerHeight+.5)bad.push(name)
        for(const other of boxes.slice(i+1)){
          const b=other.getBoundingClientRect()
          if(Math.min(a.right,b.right)-Math.max(a.x,b.x)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>.5)bad.push(name+' / '+(other.id||other.className||other.tagName))
        }
      }
      return bad
    })
    assert.deepEqual(overlaps,[],width+' by '+height+' cover '+overlaps.join())
  }
  if(safari)await page.setViewportSize({width:390,height:844})
  const press=id=>page.locator('#'+id)[safari?'tap':'click']()
  const seek=t=>page.evaluate(t=>{
    const slider=document.querySelector('#position')
    slider.value=String(t)
    slider.dispatchEvent(new Event('input',{bubbles:true}))
    return document.querySelector('#caption').textContent
  },t)
  await press('start')
  await page.waitForFunction(()=>music.currentTime>.2)
  await page.keyboard.press('k')
  assert.equal(await page.evaluate(()=>music.paused&&!music.muted),true)
  assert.match(await seek(edit.cuts.dawn+9),/city/)
  assert.match(await seek(2),/mathematicians/)
  assert.match(await seek(edit.cuts.black+.5),/dark/)
  assert.match(await seek(edit.cuts.post+1),/Armstrong/)
  assert.match(await seek(edit.cuts.letter+3),/Claude/)
  // The master carries the sole speaking voice even on a backward seek.
  {
    const start=edit.cuts.numberphile
    const text=await seek(start+2)
    assert.match(text,/Terence Tao.*Numberphile/)
    await page.waitForFunction(()=>window.interview?.readyState>=2&&!interview.seeking&&Math.abs(interview.currentTime-2)<.05)
    const info=await page.evaluate(()=>[interview.paused,interview.playsInline,interview.muted,interview.duration])
    assert.deepEqual(info,[true,true,true,interview.frames/interview.fps])
    await page.keyboard.press('k')
    await page.waitForFunction(t=>music.currentTime>t+2.7&&!music.paused&&!interview.paused&&
      !interview.seeking&&Math.abs(music.currentTime-t-interview.currentTime)<.1,start)
    await page.keyboard.press('k')
    await page.waitForFunction(()=>music.paused&&interview.paused)
    await seek(start+.32)
    await page.waitForFunction(()=>interview.paused&&!interview.seeking&&Math.abs(interview.currentTime-.32)<.05)
    assert.match(await seek(edit.cuts.later+.5),/36 days/)
    assert.ok(await page.evaluate(()=>interview.paused))
  }
  assert.match(await seek(edit.cuts.loom+5),/175,187/)
  assert.match(await seek(edit.cuts.theorem+3),/Proved/)
  await press('info')
  assert.ok(await page.locator('#notes[open] a').count()>=18)
  await press('close')
  await press('reduce')
  assert.equal(await page.locator('#reduce').getAttribute('aria-pressed'),'true')
  await seek(edit.cuts.ideas+1)
  await press('reduce')
  await seek(edit.duration)
  assert.equal(await page.getAttribute('body','data-state'),'end')
  await press('replay')
  await page.waitForFunction(()=>!music.paused&&music.currentTime>.1&&music.currentTime<2)
  await page.keyboard.press('k')
  if(canvas)assert.ok(await page.evaluate(()=>window.fallback))
  console.log('Offline controls, cues, audio, seek and replay passed',browser.browserType().name(),canvas?'(canvas)':'')
  for(const size of [[800,450],[516,531],[344,614],[340,742],[700,579],[921,401]]){
    const {minimum,total,word,at}=await page.evaluate(contrast,size)
    assert.ok(total>85,'too few captions sampled')
    assert.ok(minimum>=4.5,size+' low contrast under '+word+' at '+at+'s ('+minimum+')')
    console.log(size.join('×'),total,'lines, minimum',minimum.toFixed(2),'at',at)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}

// Draw the real captions into a separate mask. Sample the moving scene
// through the solid interiors of the letters only, omitting fade frames.
async function contrast([width,height]){
  const screen=document.querySelector('#screen')
  const film=screen.getContext('2d')
  function scratch(){
    const canvas=document.createElement('canvas')
    canvas.width=width;canvas.height=height
    return canvas.getContext('2d',{willReadFrequently:true})
  }
  const ink=scratch(),image=scratch()
  const draw=film.fillText
  const linear=Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4)
  const luminance=(c,i)=>.2126*linear[c[i]]+.7152*linear[c[i+1]]+.0722*linear[c[i+2]]+.05
  const boxes=[]
  const result={minimum:Infinity,total:0}
  film.fillText=function(word,x,y,limit){
    if(!['#fff8e8','#ffd27c','#ffdb92'].includes(this.fillStyle))return draw.apply(this,arguments)
    if(this.globalAlpha<.96)return
    const m=this.getTransform()
    ink.setTransform(m)
    ink.font=this.font;ink.textAlign=this.textAlign;ink.textBaseline=this.textBaseline
    ink.fillStyle=this.fillStyle
    const a=ink.measureText(word)
    const span=Math.min(limit??Infinity,a.width)*m.a
    const left=x*m.a+m.e-(ink.textAlign==='center'?span/2:0)
    draw.apply(ink,arguments)
    boxes.push([word,Math.floor(left),Math.ceil(left+span),Math.floor((y-a.actualBoundingBoxAscent)*m.d+m.f),Math.ceil((y+a.actualBoundingBoxDescent)*m.d+m.f)])
  }
  try{
    for(const at of [1.74,4.7,7,11,13.54,17,20,22,25,27.84,31.7,33.9,34.9,59,63.5,66.7,68.64,70.4,75.2,77.2,78,81,84,88.7,89.8,94,101,104,106.72,108,110.72,113,115.5,117.4,131,140,145]){
      boxes.length=0
      ink.resetTransform()
      ink.clearRect(0,0,width,height)
      await window.capture(at,width,height)
      image.drawImage(screen,0,0)
      const bg=image.getImageData(0,0,width,height).data
      const fg=ink.getImageData(0,0,width,height).data
      for(const [word,x0,x1,y0,y1] of boxes){
        const ratio=[]
        for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
          const i=4*(y*width+x)
          if(fg[i+3]>=180)ratio.push(luminance(fg,i)/luminance(bg,i))
        }
        if(ratio.length<10)continue
        // Disregard occasional isolated spark pixels.
        const minimum=ratio.sort((a,b)=>a-b)[Math.floor(ratio.length*.01)]
        result.total++
        if(minimum<result.minimum)Object.assign(result,{minimum,at,word})
      }
    }
    return result
  }finally{film.fillText=draw}
}
