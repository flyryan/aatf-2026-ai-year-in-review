// Exercise the actual player in headless Chrome. Silence the device only.
// Keep sound enabled in the film so a missing gesture or track fails the test.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from '@playwright/test'
import sharp from 'sharp'
import october from '../art/october/cues.json' with {type:'json'}
import octoberCopy from '../art/october/captions.json' with {type:'json'}
import edition from '../art/riemann/edit.json' with {type:'json'}
import interview from '../art/riemann/numberphile.json' with {type:'json'}
import {site,lead,filmFile,credit,novemberMedia,last,extra} from './previously-film.mjs'
import {tools} from '../src/breakdown/copy.ts'
import {room as files} from '../src/breakdown/files.ts'

const url=process.argv[2]||pathToFileURL(filmFile).href
const offline=url.startsWith('file:')
// The size the film is watched at. FILM_SIZE=550x950 takes the same way upright.
const [wide,high]=(process.env.FILM_SIZE||'950x550').split('x').map(Number)
const source=readFileSync(site+'/index.html','utf8')
const duration=Number(source.match(/id="position"[^>]+max="([\d.]+)"/)?.[1])
const starts=[...source.matchAll(/data-jump="(\d+)" aria-label="Play from (\w+)"/g)].map(m=>[Number(m[1]),m[2]])
assert.ok(duration>=705&&starts[0][0]===lead+52)
const december=starts.find(([,name])=>name==='December')?.[0]
if(site==='working/december/site')assert.ok(december,'Missing December chapter')
const november=starts.find(([,name])=>name==='November')?.[0]
if(site==='working/november/site')assert.ok(november,'Missing November chapter')
if(november){
  assert.equal(starts.length,december?12:11)
  const manifest=JSON.parse(source.match(/<meta name="film-cels" content='([^']+)'/)?.[1])
  for(const file of await novemberMedia(true))assert.ok(manifest[file]?.[1]>0,'Missing '+file)
  assert.ok(readFileSync(site+'/licenses.txt','utf8').includes(credit(!!december)))
  if(december)assert.match(readFileSync(site+'/licenses.txt','utf8'),/fflate[\s\S]*Arjun Barrett/)
  if(december){
    const {paintings,latest,strips,spares,listens,pages}=await import('../src/december/media.ts')
    const required=[...[...paintings.map(k=>'december/'+k),...latest].flatMap(k=>['webp','avif'].map(ext=>k+'.'+ext)),
      ...[...strips,...spares].map(k=>'astra/'+k+'.webp'),...pages.map(k=>'opus/'+k+'.webp'),...files.map(f=>'opus/room/'+f),...listens.map(f=>'astra/'+f.replace('.flac','.m4a'))]
    required.push(...(await import('../src/overture/peek.ts')).files)
    for(const file of required)assert.ok(manifest[file]?.[1]>0,'Missing '+file)
    assert.match(source,/<meta name="film-town" content="\.\/assets\/town-[\w-]+\.js">/)
  }
}
// The single file makes the film's sound itself. The hosted page brings it along.
const hear=()=>{
  const Audio=window.Audio
  window.Audio=class extends Audio{constructor(...args){super(...args);window.track=this}}
  document.addEventListener('loadstart',e=>{if(e.target.id==='soundtrack')window.track=e.target},true)
}
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']})
try{
  const page=await browser.newPage({viewport:{width:1060,height:636},offline})
  // Open the paper town and say whether it is live. Without WebGL 2 it is a
  // picture, the poem and the story. Any other browser must get the town.
  let town=false
  const visit=async button=>{
    await page.locator(button).click()
    const desk=page.locator('#town .desk:is(.live,.flat)')
    await desk.waitFor({timeout:90000})
    if(await desk.evaluate(d=>d.matches('.live')))return true
    assert.equal(await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),false,'The town stayed flat in a browser that can draw it')
    await page.waitForFunction(()=>document.querySelector('#town [data-room]').shadowRoot.querySelector('#picture').naturalWidth>0)
    assert.equal(await desk.locator('#poem li').count(),14)
    return false
  }
  // How much of the front of the desk is brown, and how much of the picture
  // above it changes within three pixels, as handwriting does. The wood reads
  // .97, and the writing .42 on a graphics card and .38 on SwiftShader. In a
  // town that opened without its artwork they were .09 and .18.
  const artwork=async()=>{
    const clip=await page.evaluate(()=>{
      const root=document.querySelector('#town [data-room]').shadowRoot,box=s=>root.querySelector(s).getBoundingClientRect()
      const x=box('.sheet').right+8,y=box('#close').bottom+8
      return {x,y,width:innerWidth-x-8,height:box('.bench').top-y-4}
    })
    const png=(await page.screenshot({clip})).toString('base64')
    return page.evaluate(async png=>{
      const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))]))
      const {width:w,height:h}=image,c=new OffscreenCanvas(w,h).getContext('2d');c.drawImage(image,0,0)
      const {data:d}=c.getImageData(0,0,w,h)
      let front=0,brown=0,above=0,sharp=0
      for(let y=0;y<h;y++)for(let x=3;x<w;x++){
        const i=(y*w+x)*4,[r,g,b]=[d[i],d[i+1],d[i+2]]
        if(y>h*.88){front++;if(r>g&&g>b&&r-b>12)brown++}
        else if(y<h*.62){above++;if(Math.abs(r+g+b-d[i-12]-d[i-11]-d[i-10])>15)sharp++}
      }
      return {wood:+(brown/front).toFixed(3),writing:+(sharp/above).toFixed(3)}
    },png)
  }
  // On a phone: two quick taps on a side go ten seconds, every further one ten more,
  // and at no moment does the page look paused.
  const touch=async()=>{
    const phone=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,offline}),page=await phone.newPage()
    page.on('pageerror',e=>errors.push('On a phone: '+e.message.slice(0,160)))
    await page.addInitScript(hear)
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000})
    await page.waitForFunction(()=>!document.body.classList.contains('loading')&&window.track?.readyState>0,null,{timeout:90000})
    const stands=()=>page.waitForFunction(()=>!track.seeking&&!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:120000})
    // Both taps in one turn of the page, whatever else it has to do. The jump counts from
    // the picture, which stands well behind the sound on a machine without a graphics card.
    const taps=(x,n=2)=>page.evaluate(([x,n])=>{
      const from=Number(document.querySelector('#position').value),el=document.querySelector('#screen'),at={clientX:390*x,clientY:380,bubbles:true}
      // All made first, as the film goes by when a finger was there: without a graphics
      // card one jump can take longer to draw than the time it waits for a further tap.
      const fingers=Array.from({length:n},()=>[new PointerEvent('pointerdown',{...at,pointerType:'touch'}),new MouseEvent('click',at)]).flat()
      for(const e of fingers)el.dispatchEvent(e)
      return {from,time:Number(document.querySelector('#position').value),state:document.body.dataset.state,mark:document.querySelector('.skipping #skip b')?.textContent}
    },[x,n])
    // The last link on the cover: the ending, or December.
    await page.locator('#chapters button').last().tap();await stands()
    const from=await page.evaluate(()=>Number(document.querySelector('#chapters button:last-child').dataset.jump))
    await page.waitForFunction(t=>!track.paused&&track.currentTime>t+.5,from,{timeout:60000})
    const back=await taps(.1)
    assert.equal(back.mark,'−10 s');assert.equal(back.state,'playing')
    assert.ok(Math.abs(back.from-10-back.time)<.02,'Ten seconds back from '+back.from+' is '+back.time)
    await stands();await page.waitForFunction(()=>!track.paused&&track.volume===1&&!document.body.classList.contains('skipping'),null,{timeout:60000})
    const on=await taps(.9,3)
    assert.equal(on.mark,'+20 s');assert.equal(on.state,'playing');assert.ok(Math.abs(on.time-on.from-20)<.02,'Twenty seconds on from '+on.from+' is '+on.time)
    await stands();await page.waitForFunction(()=>!document.body.classList.contains('skipping'))
    // Real fingers: one in the middle pauses, two on a side of a film that stands still leave it still.
    await page.touchscreen.tap(195,380);assert.equal(await page.evaluate(()=>document.body.dataset.state),'paused')
    const stood=await page.evaluate(()=>Number(document.querySelector('#position').value))
    // One after the other, as fingers are, and each with the time it stands for: a busy
    // machine can take longer to pass two taps on than the film lets lie between them.
    await stands()
    const hand=await phone.newCDPSession(page),now=Date.now()/1000
    for(const [type,after] of [['touchStart',0],['touchEnd',.04],['touchStart',.14],['touchEnd',.18]])
      await hand.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchStart'?[{x:40,y:380}]:[],timestamp:now+after})
    await stands()
    const [time,state,zoom]=await page.evaluate(()=>[Number(document.querySelector('#position').value),document.body.dataset.state,visualViewport.scale])
    assert.ok(Math.abs(stood-10-time)<.02,'Ten seconds back from '+stood+' is '+time);assert.equal(state,'paused');assert.equal(zoom,1)
    await phone.close()
  }
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message.slice(0,160)))
  // Chrome only warns about a picture that never loaded and went to the card empty.
  page.on('console',m=>{if(m.type()==='error'||/WebGL.*INVALID/.test(m.text()))errors.push(m.text().slice(0,160))})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)})
  // The browser remembers 250 files and then stops, just before the ending's are counted.
  await page.addInitScript(()=>performance.setResourceTimingBufferSize(5000))
  await page.addInitScript(hear)
  await page.addInitScript(checkVideo=>{
    const create=document.createElement
    document.createElement=function(...args){
      const node=create.apply(this,args)
      if(node instanceof HTMLVideoElement)window.interview=node
      return node
    }
    if(checkVideo){
      // A decoded video can still be hidden behind the fallback still.
      // Observe the frames actually delivered to the film canvas.
      window.clipFrames=[]
      window.clipStills=0
      const draw=CanvasRenderingContext2D.prototype.drawImage
      CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
        const result=draw.call(this,image,...args)
        if(this.canvas.id==='screen'){
          if(image===window.interview)clipFrames.push(image.currentTime)
          else if(clipFrames.length&&image instanceof HTMLImageElement&&
            (window.overtureFiles?image.src===overtureFiles['riemann/numberphile.webp']:
              /\/riemann\/numberphile\.(avif|webp)(\?|$)/.test(image.src)))window.clipStills++
        }
        return result
      }
    }
  },!!november)
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000})
  await page.waitForFunction(()=>!document.body.classList.contains('loading')&&window.track?.readyState>0,null,{timeout:90000})
  await page.evaluate(()=>document.fonts.ready)
  const initial=await page.evaluate(()=>[track.paused,track.muted,track.currentTime,track.duration])
  assert.deepEqual(initial.slice(0,3),[true,false,0])
  assert.ok(Math.abs(initial[3]-duration)<.04)
  // The ending is large. Nothing of it comes before the film's last minutes.
  const ending=()=>page.evaluate(()=>performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname).filter(p=>/\/ending[/-]/.test(p)))
  if(!offline){
    const early=await page.evaluate(()=>performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname))
    assert.equal(early.some(p=>/\/(january|may|august|september|october|november|riemann|astra|opus|december|peek)\//.test(p)),false)
  }
  const sizes=[[320,568],[375,667],[390,844],[418,900],[768,1024],[844,390],[1280,720],[1440,900]]
  if(november)sizes.push([568,320],[640,360],[740,360],[812,375])
  if(december)sizes.push([544,328],[650,370],[695,375],[765,410],[880,430],[1024,576],[1024,1024],[641,359],[696,390],[697,391],[766,678],[876,775],[1140,1231],[1600,1416])
  if(extra)sizes.push([430,932],[550,950],[575,420],[576,420],[667,375],[750,420],[751,420],[940,832],[976,864],[1094,615],[2560,1440])
  // A notice never lies on anything one can press. The long one takes two lines on a phone.
  const notice=()=>page.evaluate(()=>{
    const status=document.querySelector('#status'),buttons=[...document.querySelectorAll('button,a,#position')].filter(b=>b.checkVisibility({visibilityProperty:true}))
    const bad=['Loading the credits','Sound unavailable. Playback will continue silently.'].flatMap(text=>{
      status.textContent=text
      const a=status.getBoundingClientRect(),on=buttons.filter(button=>{
        const b=button.getBoundingClientRect()
        return Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)
      })
      return [...on.map(b=>text+' lies on '+(b.id||b.textContent.trim())),...a.x<0||a.y<0||a.right>innerWidth?[text+' runs out of the page']:[]]
    })
    status.textContent=''
    return bad
  })
  const notices=async where=>{
    for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[550,950],[844,390],[1280,720]]){
      await page.setViewportSize({width,height})
      assert.deepEqual(await notice(),[],width+'x'+height+' '+where)
    }
    await page.setViewportSize({width:wide,height:high})
  }
  // The speed isn't offered on the cover.
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height})
    if(december)assert.deepEqual(await notice(),[],width+'x'+height+' on the cover')
    const bad=await page.evaluate(()=>{
      const nav=document.querySelector('#chapters')
      if(nav.childElementCount>11&&nav.scrollWidth-nav.clientWidth>1)return ['Month row overflow']
      const elements=[...document.querySelectorAll('#poster button,#modes button:not(#speed),#poster h1,.brand,.credit')]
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
  await page.setViewportSize({width:wide,height:high})
  const play=async (selector,from=0)=>{
    await page.locator(selector).click()
    await page.waitForFunction(start=>!track.paused&&!track.seeking&&track.currentTime>start+.12&&!track.muted,from)
    await page.keyboard.press('k')
    await page.waitForFunction(()=>document.body.dataset.state==='paused')
  }
  const seek=async t=>{
    await page.evaluate(time=>{
      const position=document.querySelector('#position')
      position.value=String(time);position.dispatchEvent(new Event('input'))
    },t)
    // Without a graphics card the credits take their time to unpack.
    await page.waitForFunction(()=>!track.seeking&&!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:120000})
    const [at,text]=await page.evaluate(()=>[track.currentTime,document.querySelector('#caption').textContent])
    assert.ok(Math.abs(at-t)<.05,t+' seek failed at '+at)
    assert.ok(text.length>0)
    return text
  }
  if(november){
    await play('#chapters [aria-label="Play from November"]',november)
    assert.match(await page.locator('#caption').textContent(),/Astra/)
    await play('#again')
  }else await play('#start')
  for(const [t,match] of [[.5,/2027/],[3,/Previously/],[17,/faster/],[24,/notebook/],[30,/pencil/],[41,/Boris/],[43.8,/turns/],[44.8,/five/],[59,/10,000/]]){
    assert.match(await seek(t),match)
  }
  // The ending has a place of its own after December, for as long as it plays.
  const place=await page.evaluate(()=>[...document.querySelectorAll('#chapters [data-ending]')].map(b=>[Number(b.dataset.jump),b.textContent]))
  const {start:over,landing:until}=await import('../src/ending/timing.ts')
  assert.deepEqual(place,extra?[[+(lead+over).toFixed(3),'Ending']]:[])
  const sources=async([t,name])=>{
    await seek(t+.1)
    await page.keyboard.press('s')
    await page.locator('#notes').waitFor({state:'visible'})
    assert.equal(await page.locator('#month').inputValue(),String(t),name)
    assert.ok(await page.locator('[data-sources="'+t+'"]').isVisible())
    await page.locator('#notes #close').click()
  }
  for(const month of starts)await sources(month)
  if(december){await seek(december+4);await notices('in December')}
  // The interview now plays only in the Riemann sequence. A jump to
  // the end of the October 6 shot should continue straight into October 7.
  if(starts.some(([,name])=>name==='October')){
    const launch=lead+october.start
    assert.match(await seek(launch+8),/TPUs/)
    const cut=launch+october.shots.find(s=>s.id==='withdrawal').start
    assert.match(await seek(cut-.1),/quasi-Riemann/)
    assert.match(await seek(cut+.1),/geometry proof used \+1 instead of −1/)
    const eth=launch+octoberCopy.eth.follow.at
    assert.match(await seek(eth-.1),/Exponential Time/)
    assert.match(await seek(eth+.1),/Lokshtanov.*50 of his/)
    // Standalone November decodes all its media up front. A streamed
    // preview should still be waiting for the Riemann chapter.
    assert.equal(await page.evaluate(()=>!!window.interview),!!november&&offline)
    const reply=await seek(launch+october.duration-2)
    for(const line of octoberCopy.aurora.poem)assert.ok(reply.includes(line),line)
  }
  if(november){
    const {start,end,at,presentation,cityInsert}=await import('../src/november/timing.ts')
    assert.equal(november,lead+start)
    assert.equal(december??duration,november+end)
    assert.equal(at.unforced-at.riemann,edition.duration+cityInsert.seconds)
    const feature=november+at.riemann
    const insert=feature+edition.cuts.numberphile
    assert.match(await seek(november+at.hydrogen+1),/Hydrogen/)
    const inquiry=november+at.departure
    assert.match(await seek(inquiry+1),/suspected Megaspeed/)
    const name=await seek(inquiry+7)
    assert.match(name,/NVIDIA’s board said CEO Jensen Huang/)
    assert.doesNotMatch(name,/resigned/)
    assert.match(await seek(inquiry+10),/resigned as CEO/)
    // Sample off the white centre line on either side of the one-cycle
    // contact as the spark crosses to the printer. Both halves stay lit.
    const {wave,packageView}=await import('../src/november/crossing/silicon.ts')
    const exit=99.3
    await seek(november+presentation(exit))
    const [cw,ch]=await page.locator('#screen').evaluate(c=>[c.width,c.height])
    const view=packageView(cw,ch,exit)
    const pad=wave(1).at(-1)
    const halves=await page.locator('#screen').evaluate((canvas,{x,y,k,tilt,angle,pad})=>{
      const c=canvas.getContext('2d')
      return [-3,3].map(offset=>{
        const u=pad[0]+offset,v=pad[1]+4
        return c.getImageData(x+k*(u*Math.cos(angle)-v*Math.sin(angle)),
          y+k*tilt*(v*Math.cos(angle)+u*Math.sin(angle)),1,1).data[1]
      })
    },{...view,pad})
    assert.ok(halves.every(g=>g>180),'Split one-cycle contact '+halves)
    assert.match(await seek(feature+.4),/mathematicians.*pub/)
    assert.match(await seek(insert+1.02),/Terence Tao.*Numberphile/)
    await page.waitForFunction(()=>!interview.seeking&&Math.abs(clipFrames.at(-1)-1.02)<.01)
    const video=await page.evaluate(()=>[interview.muted,interview.playsInline,interview.duration,interview.videoWidth])
    assert.deepEqual(video.slice(0,2),[true,true])
    assert.ok(Math.abs(video[2]-interview.frames/interview.fps)<.01&&video[3]>0)
    await page.keyboard.press('k')
    await page.waitForFunction(t=>!track.paused&&!interview.paused&&clipFrames.at(-1)>1.36&&
      Math.abs(track.currentTime-t-clipFrames.at(-1))<.15,insert)
    await page.keyboard.press('k')
    await page.waitForFunction(()=>track.paused&&interview.paused)
    await page.locator('#reduce').click()
    const [frames,stills]=await page.evaluate(()=>[clipFrames.length,clipStills])
    assert.match(await seek(insert+6.14),/2050/)
    assert.equal(await page.evaluate(()=>clipFrames.length),frames,'Reduced motion should hold the interview still')
    assert.ok(await page.evaluate(()=>clipStills)>stills,'Missing reduced-motion interview image')
    await page.locator('#reduce').click()
    await page.waitForFunction(()=>!interview.seeking&&Math.abs(clipFrames.at(-1)-6.14)<.01)
    assert.match(await seek(feature+edition.cuts.black+.2),/goes dark/)
    assert.match(await seek(feature+edition.cuts.later+.2),/36 days/)
    assert.match(await seek(feature+edition.cuts.certified+.2),/hereby certify/)
    assert.match(await seek(feature+edition.cuts.dawn+1),/city/)
    assert.match(await seek(november+at.unforced+1),/Navier/)
    assert.match(await seek(november+at.return+2),/reinstate Jensen Huang/)
    assert.match(await seek(november+at.return+7),/empty holder/)
    assert.match(await seek(november+at.return+10),/Huang returned as CEO/)
    assert.match(await seek(november+at.link+1),/Neuralink’s brain implant/)
    assert.match(await seek(november+at.link+5),/FDA authorized Neuralink’s pivotal trial/)
    assert.match(await seek(november+at.putt+2),/two head switches.*minigolf/i)
    assert.match(await seek(november+end-1),/31 days/)
    assert.ok(await page.evaluate(()=>interview.paused))
  }
  if(december){
    const {start,end,at,poem}=await import('../src/december/timing.ts')
    assert.equal(december,lead+start)
    assert.ok(Math.abs(duration-december-end-extra)<1e-6)
    if(!offline)assert.deepEqual(await ending(),[],'The ending should wait for the last minutes')
    for(const [scene,phrase] of [
      ['memory',/drawer/],['orbit',/satellites/],['qwen',/Opus 4.6/],['astra',/given 6 hours/],
      ['scanner',/microfilm/],['lyria',/Lyria 4/],['agents',/43,000/],['claude',/3D/],
      ['pretraining',/pretraining/],['wait',/14-day head start/],['voyager',/early access/],['cosmos',/universe/],['locks',/weaknesses in cryptography/],['vote',/331 to 0/],
      ['metr',/861 breakouts/],['thousands',/five agents by hand/],['slowdown',/substantially slowed/]
    ])assert.match(await seek(december+at[scene]+.74),phrase)
    // One scene hands over twice.
    assert.match(await seek(december+at.thousands+4),/tens of thousands/)
    assert.match(await seek(december+at.thousands+8),/under 3%/)
    assert.match(await seek(december+at.slowdown+9),/how smart AI can get/)
    assert.match(await seek(december+at.slowdown+9.7),/full Birch and Swinnerton-Dyer conjecture/)
    assert.match(await seek(december+at.slowdown+20),/Gemini from helping break encryption/)
    assert.match(await seek(december+at.slowdown+33),/attacker copied code from two Gemini 4 models/)
    assert.match(await seek(december+at.slowdown+34),/Langlands wrote 17 pages/)
    assert.match(await seek(december+at.slowdown+45),/18 million lines of Lean/)
    assert.match(await seek(december+end-.5),/Six of eight checks have passed/)
    // Claude's film has a hard cut at each end. The description, the art and
    // the entry in Sources change on the same frame as the picture.
    const {cues:film}=await import('../src/opus/cues.ts')
    for(const [cut,before,after] of [[at.opus,/3D/,film[0][1]],[at.pretraining,film.at(-1)[1],/pretraining/]]){
      const check=(text,want)=>want instanceof RegExp?assert.match(text,want):assert.equal(text,want)
      check(await seek(december+cut-.02),before)
      check(await seek(december+cut),after)
      check(await seek(december+cut+.02),after)
      // A link can ask for a hair less. The words still follow the picture.
      await page.evaluate(()=>{document.querySelector('#position').step='any'})
      check(await seek(december+cut-2e-4),after)
      await page.evaluate(()=>{document.querySelector('#position').step='.01'})
    }
    // A story link lands on the first frame. Without a graphics card the film
    // is seconds further on by the time it pauses, so find its description there.
    assert.match(film[0][1],/given 6 hours/)
    for(const id of ['opus','pretraining']){
      await page.keyboard.press('s')
      await page.evaluate(()=>track.addEventListener('seeking',()=>{track.landed=track.currentTime},{once:true}))
      await page.locator('#story-'+id+' [data-jump]').click()
      await page.waitForFunction(t=>!track.paused&&!track.seeking&&track.currentTime>=t,december+at[id])
      await page.keyboard.press('k')
      await page.waitForFunction(()=>document.body.dataset.state==='paused')
      const {landed,now}=await page.evaluate(()=>({landed:track.landed,now:track.currentTime}))
      assert.ok(Math.abs(landed-december-at[id])<.05,id+' landed at '+landed)
      if(id==='opus')assert.equal(await seek(now),film.findLast(c=>c[0]<=now-december-poem+1e-6)[1])
      else assert.match(await page.locator('#caption').textContent(),/pretraining/)
    }
    assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource')
      .some(r=>/astra\/(Music|Places)\./.test(r.name))),false,'The split tracks should wait for the listener')
    await page.keyboard.press('s')
    await page.locator('#notes [data-listen]').click()
    const room=page.locator('#making')
    await room.waitFor({state:'visible'})
    const playButton=room.locator('#play')
    await playButton.click({timeout:60000})
    await page.waitForFunction(()=>document.querySelector('[data-room]').shadowRoot.querySelector('#position').valueAsNumber>.12)
    assert.ok(await page.evaluate(()=>track.paused))
    await room.locator('#back').click()
    await room.waitFor({state:'hidden'})
    // How Claude built its town. Nothing of it arrives before it is opened.
    assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource')
      .some(r=>/assets\/town-|opus\/room[/-]/.test(r.name))),false,'The paper town should wait to be opened')
    town=await visit('#notes [data-town]')
  }
  if(town){
    const desk=page.locator('#town .desk'),bridge=desk.locator('#poem').getByRole('button',{name:'bridge',exact:true})
    // Without a graphics card one picture of the town takes seconds, and a
    // click by Playwright waits for several. So the town stands still here,
    // and the buttons are pressed as soon as nothing lies over them.
    const still=on=>page.emulateMedia({reducedMotion:on?'reduce':'no-preference'})
    const press=button=>button.evaluate(el=>{
      el.scrollIntoView({block:'nearest',inline:'nearest'})
      const r=el.getBoundingClientRect(),top=el.getRootNode().elementFromPoint(r.x+r.width/2,r.y+r.height/2)
      if(el.disabled||!el.contains(top))throw Error('Cannot press '+(el.ariaLabel||el.textContent)+', '+(el.disabled?'disabled':'under '+(top?.id||top?.className||top?.localName)))
      el.click()
    })
    await still(true)
    for(const [pressed,heard] of [['false','The bridge folds away.'],['true','The bridge folds up.']]){
      await press(bridge)
      assert.equal(await bridge.getAttribute('aria-pressed'),pressed)
      assert.equal(await desk.locator('#said').textContent(),heard)
    }
    // With the moon away it is day, and the desk is lit.
    await press(desk.locator('#poem').getByRole('button',{name:'moon',exact:true}))
    await desk.locator('#line').fill('A train and an owl')
    assert.equal(await desk.locator('#reply').textContent(),'Folds up: train and owl.')
    for(const {id,name,help} of tools){
      if(id==='set')await still(false)
      await press(desk.locator('#tools').getByRole('button',{name}))
      assert.equal(await desk.locator('#help').textContent(),help)
      // Choosing Set starts the poem.
      if(id==='set')await page.waitForFunction(()=>document.querySelector('#town [data-room]').shadowRoot.querySelector('#beat').valueAsNumber>1,null,{timeout:60000})
      if(id==='set')await still(true)
    }
    // The controls all work without the artwork, so look at the picture: wood
    // along the front of the desk, and writing on the school laid flat.
    // Upright, the poem lies in front of that part of the desk.
    await desk.locator('#which').selectOption('school')
    let seen,tries=0
    if(wide>high){
    do{await page.waitForTimeout(1000);seen=await artwork()}while((seen.wood<.5||seen.writing<.27)&&++tries<45)
    assert.ok(seen.wood>=.5&&seen.writing>=.27,'The town opened without its artwork: '+JSON.stringify(seen))
    console.log('The town has its artwork:',JSON.stringify(seen))
    }
    await still(false)
  }
  if(december){
    assert.ok(await page.evaluate(()=>track.paused))
    await page.locator('#town #close').click()
    await page.locator('#town').waitFor({state:'hidden'})
    await page.locator('#notes #close').click()
  }
  if(december){
    // The picture above the scrubber names the time a click there gives, also
    // at both ends, where the thumb stops short of the edge.
    const rail=await page.locator('#position').boundingBox(),y=rail.y+rail.height/2
    for(const x of [rail.x+1,rail.x+rail.width*.37,rail.x+rail.width*.83,rail.x+rail.width-1].map(Math.round)){
      await page.mouse.move(x,y)
      await page.waitForFunction(()=>!document.querySelector('#peek canvas').style.visibility)
      const card=await page.evaluate(()=>{
        const {left,right,bottom}=document.getElementById('peek').getBoundingClientRect()
        return {said:document.querySelector('#peek span').textContent.split(' · ')[0],left,right,bottom}
      })
      assert.ok(card.left>=0&&card.right<=wide&&card.bottom<=rail.y,'Scrubber picture at '+JSON.stringify(card))
      await page.mouse.down()
      await page.mouse.up()
      // The last of these lands in the credits: as long as for any other jump.
      await page.waitForFunction(()=>!track.seeking&&!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:120000})
      assert.equal((await page.locator('#elapsed').textContent()).split(' / ')[0],card.said)
    }
    await page.mouse.move(400,100)
    assert.ok(await page.locator('#peek').isHidden())
  }
  if(december&&extra){
    const {start,landing,at:part}=await import('../src/ending/timing.ts'),{default:said}=await import('../src/ending/says.json',{with:{type:'json'}})
    // Every part draws something, says what it shows, and keeps the player's clock.
    for(const [from,lines] of [[0,said.landing],...last==='credits'?Object.entries(part).map(([id,t])=>[landing+t,said[id]]):[]]){
      const [t,text]=lines[Math.min(1,lines.length-1)]
      assert.equal(await seek(lead+start+from+t+.4),text)
      // The offline film goes on without waiting: until a place stands, the picture before the jump stays.
      await page.waitForFunction(on=>[...document.querySelectorAll('#theater canvas')].filter(c=>c.offsetParent).at(-1).id===on,from<landing?'landing':'hall',{timeout:120000})
      const {channels}=await sharp(await page.locator('#theater').screenshot()).stats()
      assert.ok(Math.max(...channels.map(c=>c.stdev))>4,'Nothing to see at '+(from+t))
    }
    // Also while a way into one of the two films stands there.
    await seek(lead+start+20);await notices('in the closing')
    if(last==='credits'){await seek(lead+start+landing+part.films+8);await notices('in the credits')}
    // The last second still shows its picture, and says what it is.
    await seek(duration-1)
    const {channels}=await sharp(await page.locator('#theater').screenshot()).stats()
    assert.ok(Math.max(...channels.map(c=>c.stdev))>4,'Nothing to see in the last second')
    if(!offline)assert.ok((await ending()).length>12)
    // Not before December has been seen: until then nothing of the ending may have loaded.
    await sources(place[0])
    if(last==='credits'){
      await seek(lead+over+until+4)
      await page.keyboard.press('s')
      assert.equal(await page.locator('#month').inputValue(),String(place[0][0]))
      assert.equal(await page.locator('#reader [data-ending] button').count(),2)
      await page.locator('#notes #close').click()
    }
    // Somebody jumps on, and back again before the first place stands. The film goes on from there.
    if(last==='credits'){
      const [on,back]=[part.films+5,part.snow+3].map(t=>lead+start+landing+t)
      await page.evaluate(([on,back])=>new Promise(done=>{
        const position=document.querySelector('#position'),jump=t=>{position.value=String(t);position.dispatchEvent(new Event('input'))}
        jump(on);setTimeout(()=>{jump(back);done()},150)
      }),[on,back])
      await page.waitForFunction(()=>!track.seeking&&!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:120000})
        .catch(()=>assert.fail('After two quick jumps in the credits the film never comes to stand'))
      await page.evaluate(()=>{window.halts=0;new MutationObserver(()=>{if(document.querySelector('#screen').hasAttribute('aria-busy'))halts++}).observe(document.querySelector('#screen'),{attributeFilter:['aria-busy']})})
      await page.keyboard.press('k')
      const went=await page.waitForFunction(t=>track.currentTime>t,back+3,{timeout:60000}).then(()=>true,()=>false),halts=await page.evaluate(()=>window.halts)
      assert.ok(went&&!halts,'After two quick jumps in the credits the film '+(went?'halts '+halts+' times in three seconds':'stands still'))
      await page.keyboard.press('k')
      await page.waitForFunction(()=>document.body.dataset.state==='paused')
    }
  }
  await seek(duration)
  if(december)await notices('at the end')
  // The film's last picture carries the way on: at its end, or after December.
  const way=extra?'#after':'#bar'
  if(december){
    await page.locator(way+' [data-listen]').click()
    await page.locator('#making #back').click()
    assert.equal(await visit(way+' [data-town]'),town)
    await page.locator('#town #close').click()
    await page.locator('#town').waitFor({state:'hidden'})
  }
  await page.locator('#challenge').click()
  await page.locator('#playroom').waitFor({state:'visible'})
  await page.locator('#wheels [data-place="9"]').click()
  await page.locator('#returnFilm').click()
  await play(extra?'#after [data-again]':'#replay')
  assert.ok(await page.evaluate(()=>track.currentTime<3))
  // The opening has the picture to itself again.
  if(extra)assert.equal(await page.evaluate(()=>[...document.querySelectorAll('#landing,#hall')].filter(c=>!c.hidden).length),0)
  await touch()
  assert.deepEqual(errors,[])
  console.log('Passed',duration+'s',starts.length,'chapters, Sources,'+(november?' November, Riemann video, finale,':''),(december?'December, listening room, paper town'+(town?'':' (a still picture: this browser has no WebGL 2)')+', ': '')+(extra?'the '+(last==='landing'?'landing':'landing, credits')+' and end screen, ':'')+'game and replay.')
}finally{await browser.close()}
