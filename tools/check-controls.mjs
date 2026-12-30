// Uses the player as people do: keys, mouse and touch, the list of the film, the speeds, the
// way back and the place a device keeps. Needs `npm run review:site` first.
//   node tools/check-controls.mjs [name of one part]
import {chromium} from 'playwright'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {createServer} from 'node:https'
import {request} from 'node:http'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {hosted} from './ending/hosted.mjs'
import {code} from '../src/code.ts'
// The staged site by default, or the page or file named with FILM_URL.
const site=process.env.FILM_URL?{url:process.env.FILM_URL,close(){}}:await hosted(0,fileURLToPath(new URL('../working/overture/site',import.meta.url)))
const only=process.argv[2],alone=site.url.startsWith('file:')
const browser=await chromium.launch({channel:'chrome'})
let bad=0
async function open(hash='',o={},early){
  const c=await browser.newContext({viewport:{width:1280,height:800},permissions:['clipboard-read','clipboard-write'],...o}),p=await c.newPage()
  // The single file makes the film's sound itself. The hosted page brings it along.
  await p.addInitScript(()=>{const Audio=window.Audio;window.Audio=class extends Audio{constructor(...a){super(...a);window.track??=this}};document.addEventListener('loadstart',e=>{if(e.target.id==='soundtrack')window.track=e.target},true)})
  p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));p.on('console',m=>m.type()==='error'&&p.errors.push(m.text()))
  await early?.(p)
  await p.goto(site.url+hash);await p.waitForFunction(()=>!document.body.classList.contains('loading')&&!document.querySelector('#screen').hasAttribute('aria-busy')&&window.track?.readyState>0,null,{timeout:90000})
  p.t=()=>p.evaluate(()=>+document.querySelector('#position').value)
  p.state=()=>p.evaluate(()=>document.body.dataset.state)
  p.still=()=>p.waitForFunction(()=>!document.querySelector('#screen').hasAttribute('aria-busy')&&!track.seeking,null,{timeout:60000})
  p.runs=()=>p.waitForFunction(()=>{const a=track;return !a.paused&&!a.seeking&&document.body.dataset.state==='playing'&&!document.querySelector('#screen').hasAttribute('aria-busy')},null,{timeout:60000})
  return p
}
const near=(a,b,d=.06,m='')=>assert.ok(Math.abs(a-b)<=d,m+' '+a+' is not '+b)
const tests={
  async keys(){
    const p=await open('#t=1318')
    await p.keyboard.press('n');await p.still();near(await p.t(),1488)
    await p.keyboard.press('p');await p.still();near(await p.t(),1318)
    await p.keyboard.press('p');await p.still();near(await p.t(),1312)
    await p.keyboard.press('Shift+N');await p.still();near(await p.t(),1572)
    await p.keyboard.press('Shift+P');await p.still();near(await p.t(),1204)
    await p.keyboard.press('l');await p.still();near(await p.t(),1214)
    await p.keyboard.press('j');await p.still();near(await p.t(),1204)
    await p.keyboard.press('.');await p.still();near(await p.t(),1204+1/30,.011)
    await p.keyboard.press(',');await p.still();near(await p.t(),1204,.011)
    await p.keyboard.press('ArrowRight');await p.still();near(await p.t(),1209)
    assert.equal(await p.state(),'paused')
    const whole=Math.floor(await p.evaluate(()=>+document.querySelector('#position').max)+1e-6)
    assert.equal(await p.locator('#position').getAttribute('aria-valuetext'),`20 minutes 9 seconds of ${Math.floor(whole/60)} minutes${whole%60?` ${whole%60} seconds`:''}, November`)
    return p
  },
  async list(){
    const p=await open('#t=1318');await p.keyboard.press('k');await p.runs()
    await p.click('#now');await p.waitForSelector('#guide:not([hidden])')
    assert.equal(await p.state(),'playing')
    assert.match(await p.evaluate(()=>document.activeElement.textContent),/Riemann hypothesis/)
    await p.waitForTimeout(2600);assert.equal(await p.evaluate(()=>document.body.classList.contains('away')),false,'the controls stay')
    // Space still pauses: the row was reached by the mouse.
    await p.keyboard.press('k');assert.equal(await p.state(),'paused');await p.keyboard.press('k')
    await p.keyboard.press('ArrowDown');assert.match(await p.evaluate(()=>document.activeElement.textContent),/Buckmaster/)
    await p.keyboard.press('Escape');assert.equal(await p.locator('#guide').isHidden(),true)
    assert.equal(await p.evaluate(()=>document.activeElement.id),'now')
    await p.waitForTimeout(2600);assert.equal(await p.evaluate(()=>document.body.classList.contains('away')),true,'the controls go again')
    // A press on the film closes the list and the film plays on.
    await p.mouse.move(400,300);await p.click('#now');await p.waitForSelector('#guide:not([hidden])');await p.mouse.click(400,300)
    assert.equal(await p.locator('#guide').isHidden(),true);assert.equal(await p.state(),'playing')
    await p.mouse.click(400,300);assert.equal(await p.state(),'paused')
    // Typing belongs to the field.
    await p.keyboard.press('/');await p.waitForSelector('#guide:not([hidden])');await p.keyboard.type('kimi weights')
    assert.equal(await p.locator('#guide .story:visible').count(),1);await p.keyboard.press('Enter')
    await p.runs();assert.ok(await p.t()>=580&&await p.t()<584,'at '+await p.t());assert.equal(await p.locator('#guide').isHidden(),true)
    assert.match(await p.locator('#way').innerText(),/^Back to 2[12]:\d\d · November$/)
    await p.click('#way button');await p.runs();assert.ok(await p.t()>1317);assert.equal(await p.locator('#way').isHidden(),true)
    // A month in the index brings its first story to the top.
    await p.keyboard.press('c');await p.waitForSelector('#guide:not([hidden])');await p.click('#guide .index button:nth-child(4)');await p.waitForTimeout(100)
    const d=await p.evaluate(()=>{const l=document.querySelector('#guide .list'),h=[...l.querySelectorAll('h3')].find(x=>x.textContent==='March');return h.getBoundingClientRect().top-l.getBoundingClientRect().top});near(d,0,2)
    await p.keyboard.press('Escape')
    await p.keyboard.press('s');await p.waitForSelector('#notes[open]');assert.equal(await p.locator('#guide').isHidden(),true);await p.keyboard.press('Escape')
    await p.keyboard.press('?');await p.waitForSelector('#keys[open]');await p.keyboard.press('?');await p.waitForSelector('#keys',{state:'detached'})
    return p
  },
  async story(){
    // One step from the film to what is behind it: the story that plays, on top and marked, with its
    // sources and its edition. Every link in it is one that the page already had.
    const p=await open('#t=475'),links=()=>p.evaluate(()=>[...document.querySelectorAll('#reader a')].map(a=>a.href).sort())
    const before=await links(),text=await p.locator('#reader').evaluate(e=>e.textContent)
    assert.equal(await p.locator('#info').innerText(),'Read the story')
    await p.keyboard.press('k');await p.runs();await p.click('#info');await p.waitForSelector('#notes[open] .here')
    assert.equal(await p.state(),'paused')
    assert.equal(await p.evaluate(()=>document.activeElement.className),'here')
    assert.match(await p.locator('.here h3').innerText(),/^AI agents cut robot training/)
    assert.equal(await p.locator('.here .edition').innerText(),'Read it in AI News Daily, June 19')
    assert.match(await p.locator('.here .edition a').getAttribute('href'),/^https:\/\/news\.aatf\.ai\/\?date=2026-06-19/)
    assert.deepEqual(await links(),before)
    // It begins at the top of what somebody sees, and nothing else stands before it.
    const top=()=>p.evaluate(()=>document.querySelector('.here').getBoundingClientRect().top-document.querySelector('.sourceHeader').getBoundingClientRect().bottom)
    near(await top(),14,2,'the story stands at')
    // By keyboard the next stops are its own.
    await p.keyboard.press('Tab');await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'ENPIRE’s pin test')
    await p.keyboard.press('Escape');await p.runs()
    assert.equal(await p.locator('.here').count(),0);assert.equal(await p.locator('#reader').evaluate(e=>e.textContent),text)
    // More than one edition, a story that no edition had, and moments without a story.
    const at=async t=>{await p.keyboard.press('Escape');await p.evaluate(t=>{location.hash='#t='+t},t);await p.still();await p.keyboard.press('s');await p.waitForSelector('#notes[open]')}
    await at(1141);assert.match(await p.locator('.here .edition').innerText(),/^Read it in AI News Daily: October 27 \(1\) · October 28 \(2\) · October 30$/);near(await top(),14,2)
    await at(546);assert.equal(await p.locator('.here').count(),1);assert.equal(await p.locator('.here .edition').count(),0);assert.ok(await p.locator('.here .references a').count()>0)
    await at(40);assert.equal(await p.locator('.here').count(),0);assert.equal(await p.locator('#info').innerText(),'Sources')
    assert.ok(await p.locator('#notes [data-listen]').isVisible())
    await p.keyboard.press('Escape')
    // Every story of the film has its name, its date and a way on.
    const odd=await p.evaluate(()=>[...document.querySelectorAll('#reader section:has(>[data-jump]):has(>h3)')].filter(s=>!/· [A-Z][a-z]{2} \d/.test(s.firstElementChild.textContent)||!s.querySelector('.references a')).map(s=>s.id))
    assert.deepEqual(odd,[])
    return p
  },
  async moment(){
    // Share this moment, or keep it as a picture. The film stands meanwhile and goes on afterwards.
    let p=await open('#t=478')
    await p.keyboard.press('k');await p.runs();await p.click('#share');await p.waitForSelector('#moment:not([hidden])')
    assert.equal(await p.state(),'paused');const t=await p.t()
    if(!alone){
      assert.match(await p.locator('#moment').innerText(),/^Copy link to this moment\s+7:5\d\s+Save this picture\s+3456 × 2160$/)
      await p.keyboard.press('Enter');await p.runs()
      const copied=await p.evaluate(()=>navigator.clipboard.readText()),at=Number(copied.split('#t=')[1])
      assert.ok(copied.startsWith(site.url+'#t='),copied);assert.ok(at>=t-1e-6&&at<t+.0101,at+' for '+t)
      assert.match(await p.locator('#status').innerText(),/^Link to 7:5\d copied$/)
      // Whoever opens the link stands before the same picture.
      const q=await p.context().newPage();await q.goto(copied);await q.waitForFunction(()=>!document.body.classList.contains('loading'));near(await q.evaluate(()=>+document.querySelector('#position').value),t,.0101);await q.close()
      await p.click('#share')
    }
    // Escape leads back to the button, a press beside it to the film, and Play stays Play.
    await p.waitForSelector('#moment:not([hidden])');await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.activeElement.id),'share');await p.runs()
    await p.click('#share');await p.mouse.click(500,300);assert.equal(await p.locator('#moment').isHidden(),true);await p.runs()
    await p.click('#share');await p.click('#play');await p.runs();await p.keyboard.press('k');assert.equal(await p.state(),'paused')
    // The picture: large, the same moment as on the screen, and nothing of the controls in it.
    const shot=()=>p.evaluate(()=>{const s=document.querySelector('#screen');return [s.width,s.height,s.toDataURL()]})
    await p.waitForTimeout(400);const before=await shot();await p.click('#share')
    const [file]=await Promise.all([p.waitForEvent('download'),p.click('#moment button:last-child')])
    assert.match(file.suggestedFilename(),/^AATF 2026 AI Year in Review 7\.5\d\.jpg$/)
    const jpg=await file.path(),{width,height}=await sharp(jpg).metadata();assert.deepEqual([width,height],[3456,2160])
    const small=x=>sharp(x).resize(432,270,{kernel:'lanczos3'}).removeAlpha().raw().toBuffer(),[a,b]=await Promise.all([small(jpg),small(Buffer.from(before[2].split(',')[1],'base64'))])
    const off=a.reduce((n,v,i)=>n+Math.abs(v-b[i]),0)/a.length;console.log('moment: saved picture is',off.toFixed(2),'steps from the screen');assert.ok(off<3)
    await p.waitForTimeout(400);const after=await shot();assert.deepEqual(after.slice(0,2),before.slice(0,2));
    // Not dot for dot: what a scene paints ahead for a size is painted anew, at another moment.
    const [c,d]=await Promise.all([before,after].map(x=>sharp(Buffer.from(x[2].split(',')[1],'base64')).removeAlpha().raw().toBuffer())),still=c.reduce((n,v,i)=>n+Math.abs(v-d[i]),0)/c.length;assert.ok(still<.1,'the film shows another picture than before: '+still)
    assert.match(await p.locator('#status').innerText(),/^Picture saved, 3456 × 2160$/);assert.equal(await p.state(),'paused');near(await p.t(),+(await p.t()).toFixed(2))
    // Where the browser's graphics stop on the way, the canvas is dark. Nobody gets that as a picture.
    await p.evaluate(()=>{const {prototype:c}=CanvasRenderingContext2D,real=c.getImageData;let n=0;window.real=()=>{c.getImageData=real}
      c.getImageData=function(...a){const d=real.apply(this,a);if(this.canvas.width===32&&n++)d.data.fill(0);return d}})
    await p.click('#share');await p.click('#moment button:last-child');await p.waitForFunction(()=>/^Couldn’t draw/.test(document.querySelector('#status').textContent))
    await p.evaluate(()=>real());assert.equal(await p.locator('#moment').isHidden(),true);assert.deepEqual((await shot()).slice(0,2),before.slice(0,2))
    await p.keyboard.press('k');await p.runs();const from=await p.t();await p.waitForTimeout(1500);assert.ok(await p.t()>from+1);assert.deepEqual(p.errors,[]);await p.context().close()
    if(alone)return
    // An iPad: the system's sheet, for the link and for the picture among the photos.
    p=await open('#t=478',{viewport:{width:1376,height:970},hasTouch:true,isMobile:true,deviceScaleFactor:2},p=>p.addInitScript(()=>{
      Object.defineProperty(navigator,'vendor',{get:()=>'Apple Computer, Inc.'});window.sent=[];window.no=0
      navigator.canShare=()=>true;navigator.share=async o=>{if(!navigator.userActivation.isActive||no-->0)throw new DOMException('','NotAllowedError');sent.push(o.files?[o.files[0].name,o.files[0].type,o.files[0].size]:o)}
    }))
    await p.tap('#share');assert.match(await p.locator('#moment').innerText(),/^Share this moment/);await p.tap('#moment button');await p.waitForFunction(()=>sent.length===1)
    assert.deepEqual(await p.evaluate(()=>sent[0]),{title:'AI agents cut robot training time from over 90 minutes to about 40 · AATF’s 2026 AI Year in Review',url:site.url+'#t=478'})
    await p.tap('#share');await p.tap('#moment button:last-child');await p.waitForFunction(()=>sent.length===2,null,{timeout:20000})
    assert.deepEqual((await p.evaluate(()=>sent[1])).slice(0,2),['AATF 2026 AI Year in Review 7.58.jpg','image/jpeg'])
    // Where the drawing took too long for the press, one more press is asked for.
    await p.evaluate(()=>{no=1});await p.tap('#share');await p.tap('#moment button:last-child');await p.waitForFunction(()=>/ready/.test(document.querySelector('#moment').textContent),null,{timeout:20000})
    await p.tap('#moment button:last-child');await p.waitForFunction(()=>sent.length===3);assert.equal(await p.locator('#moment').isHidden(),true)
    return p
  },
  async media(){
    // The keyboard's own keys and the lock screen: what plays, and the way through it.
    const p=await open('#t=478',{},p=>p.addInitScript(()=>{
      window.hands={};const set=MediaSession.prototype.setActionHandler
      MediaSession.prototype.setActionHandler=function(name,f){hands[name]=f;return set.call(this,name,f)}
    }))
    const says=()=>p.evaluate(()=>{const m=navigator.mediaSession.metadata;return m&&[m.title,m.artist,m.album,m.artwork[0]?.src]}),press=(name,more={})=>p.evaluate(([name,more])=>hands[name]({action:name,...more}),[name,more])
    // The card has its picture before anything plays: a car may look at the first one only.
    await p.waitForFunction(()=>navigator.mediaSession.metadata?.artwork.length);assert.notEqual(await p.state(),'playing')
    await p.evaluate(()=>{window.card=navigator.mediaSession.metadata})
    await p.keyboard.press('k');await p.runs();await p.waitForFunction(()=>navigator.mediaSession.metadata.album)
    const [title,artist,album,art]=await says()
    assert.deepEqual([title,artist,album],['AI agents cut robot training time from over 90 minutes to about 40','AATF’s 2026 AI Year in Review','Jun 18'])
    assert.equal((await p.request.get(art)).headers()['content-type'],'image/jpeg');assert.ok(art.startsWith(site.url),art)
    // Cars and lock screens want it square.
    assert.deepEqual(await p.evaluate(async src=>{const i=new Image();i.src=src;await i.decode();return [i.naturalWidth,i.naturalHeight,card.artwork[0].sizes]},art),[512,512,'512x512'])
    // Browsers play and pause by themselves, so those keys are left to them.
    assert.deepEqual(await p.evaluate(()=>Object.keys(hands).sort()),['nexttrack','previoustrack','seekbackward','seekforward','seekto'])
    let t=await p.t();await press('seekbackward');await p.waitForTimeout(300);assert.ok(Math.abs(await p.t()-t+10)<1.5);await p.runs()
    await press('nexttrack');await p.waitForFunction(()=>navigator.mediaSession.metadata.album!=='Jun 17');t=await p.t()
    // The next story changes the words and leaves the picture where it is.
    assert.equal(await p.evaluate(()=>navigator.mediaSession.metadata===card&&card.artwork.length),1)
    await press('seekto',{seekTime:1000});await p.waitForFunction(()=>Math.abs(document.querySelector('#position').value-1000)<3);await p.runs()
    // A film that stands goes on standing, and nothing asks for sound.
    await p.keyboard.press('k');assert.equal(await p.state(),'paused')
    await p.evaluate(()=>{window.plays=0;const real=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){plays++;return real.call(this)}})
    t=await p.t();for(const name of ['nexttrack','seekforward','previoustrack'])await press(name)
    await p.waitForTimeout(700);assert.equal(await p.state(),'paused');assert.equal(await p.evaluate(()=>plays),0);assert.notEqual(await p.t(),t)
    // Somebody reads: a key that moves the film would do it behind their back.
    await p.keyboard.press('s');await p.waitForSelector('#notes[open]');t=await p.t();await press('nexttrack');await p.waitForTimeout(200);near(await p.t(),t,.05)
    assert.deepEqual(p.errors,[]);return p
  },
  async pictures(){
    // Whoever leaps to a month sees its pictures first, whatever else the list still waits for.
    const p=await open('#t=1318'),asked=[],dropped=[],sheet=r=>/peek\/(\d+)/.exec(r.url())?.[1]
    p.on('request',r=>{const m=sheet(r);if(m)asked.push(m)});p.on('requestfailed',r=>{const m=sheet(r);if(m)dropped.push(m)})
    if(alone)return p
    const s=await p.context().newCDPSession(p);await s.send('Network.emulateNetworkConditions',{offline:false,latency:40,downloadThroughput:1e6,uploadThroughput:1e6})
    await p.keyboard.press('c');await p.waitForSelector('#guide:not([hidden])');await p.waitForTimeout(300)
    const before=asked.length;await p.click('#guide .index button:nth-child(4)')
    const top=()=>p.evaluate(()=>{const l=document.querySelector('#guide .list').getBoundingClientRect(),r=[...document.querySelectorAll('#guide .story')].filter(x=>{const b=x.getBoundingClientRect();return b.top>=l.top&&b.bottom<=l.bottom});return r.length>0&&r.every(x=>x.querySelector('canvas').classList.contains('there'))})
    const from=Date.now();while(!await top()&&Date.now()-from<30000)await p.waitForTimeout(50)
    console.log('pictures: sheets',asked.slice(0,before).join(' '),'then',asked.slice(before).join(' '),'after',Date.now()-from,'ms');assert.ok(await top())
    // The month's own sheet comes first. One from where the list was may follow, but only
    // in place of a request that was dropped for the leap: nothing is fetched twice.
    assert.ok(asked.length>before&&!asked.slice(0,before).includes(asked[before]))
    const twice=asked.filter((x,i)=>asked.indexOf(x)<i);console.log('pictures: dropped',dropped.join(' ')||'none','asked for again',twice.join(' ')||'none')
    const times=(list,x)=>list.filter(y=>y===x).length;assert.ok(twice.every(x=>times(twice,x)<=times(dropped,x)))
    return p
  },
  async speed(){
    const p=await open('#t=905');await p.keyboard.press('k');await p.runs()
    await p.click('#speed');await p.waitForSelector('#speeds:not([hidden])')
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.speed),'1')
    await p.keyboard.press('ArrowDown');await p.keyboard.press('ArrowDown');await p.keyboard.press(' ')
    assert.equal(await p.locator('#speeds').isHidden(),true);assert.equal(await p.state(),'playing');assert.equal(await p.locator('#speed').innerText(),'1.5×')
    const a=await p.t();await p.waitForTimeout(4000);near((await p.t()-a)/4,1.5,.08)
    await p.keyboard.press('>');await p.keyboard.press('>');assert.equal(await p.evaluate(()=>track.playbackRate),2)
    // A sound that is loaded afresh keeps the speed.
    await p.evaluate(()=>track.load());assert.equal(await p.evaluate(()=>track.playbackRate),2)
    assert.equal(await p.evaluate(()=>track.preservesPitch),true)
    for(let i=0;i<6;i++)await p.keyboard.press('<');assert.equal(await p.locator('#speed').innerText(),'0.75×')
    return p
  },
  async back(){
    const p=await open('#t=990');await p.keyboard.press('k');await p.runs();await p.waitForFunction(()=>+document.querySelector('#position').value>1002);await p.keyboard.press('k');await p.keyboard.press('Shift+P');await p.still();await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
    await p.goto('about:blank');await p.goto(site.url);await p.waitForFunction(()=>!document.body.classList.contains('loading'),null,{timeout:60000})
    assert.equal(await p.locator('#way').isHidden(),true);assert.equal(await p.locator('#speed').isVisible(),false)
    await p.click('#start');await p.runs();await p.waitForSelector('#way:not([hidden])')
    assert.equal(await p.locator('#way').innerText(),'Continue from 15:05 · October')
    await p.waitForTimeout(3000);assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('#way')).opacity),'1')
    await p.click('#way button');await p.runs();assert.ok(await p.t()>=905&&await p.t()<908)
    return p
  },
  async quiet(){
    // What a screen reader would be told, by whom, while the film runs at twice its speed.
    const p=await open('#t=700');await p.keyboard.press('k');await p.runs();for(let i=0;i<4;i++)await p.keyboard.press('>')
    await p.focus('#position');await p.waitForTimeout(3200)
    await p.evaluate(()=>{window.said=[];const from=performance.now();new MutationObserver(l=>{for(const m of l){const e=m.target.nodeType===3?m.target.parentElement:m.target,live=e.closest('[aria-live],[role=status]');if(live)said.push([Math.round(performance.now()-from),live.id||live.className]);else if(m.attributeName==='aria-valuetext'&&e===document.activeElement)said.push([Math.round(performance.now()-from),'rail'])}}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-valuetext']})})
    await p.keyboard.press('c');await p.waitForSelector('#guide:not([hidden])');await p.focus('#position');await p.waitForTimeout(40000)
    const said=await p.evaluate(()=>said),own=said.filter(x=>x[1]!=='caption'),film=said.filter(x=>x[1]==='caption')
    const gaps=film.slice(1).map((x,i)=>x[0]-film[i][0]).sort((a,b)=>a-b)
    console.log('quiet: player',JSON.stringify(own),'captions',film.length,'shortest gaps ms',gaps.slice(0,5).join(' '),'median',gaps[gaps.length>>1])
    assert.ok(own.length<=3)
    const m=await p.evaluate(()=>[document.querySelector('#now').textContent,document.querySelector('#guide [aria-current=true] .when').textContent,document.querySelector('#elapsed').textContent]);console.log(m.join(' | '))
    return p
  },
  async first(){
    const gone=p=>p.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
    // Somebody who has never been here sees the opening and nothing else.
    let p=await open();await p.click('#start');await p.runs();await p.mouse.move(5,5);await p.waitForTimeout(4000)
    assert.equal(await p.locator('#way').isHidden(),true);assert.equal(await p.evaluate(()=>document.body.classList.contains('away')),true)
    assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('#bar')).opacity),'0')
    await gone(p);assert.equal(await p.evaluate(()=>localStorage.getItem('aatf-2026-place')),null)
    // A link that was opened and never played leaves nothing.
    await p.goto('about:blank');await p.goto(site.url+'#t=1318');await p.waitForFunction(()=>!document.body.classList.contains('loading'));await gone(p)
    assert.equal(await p.evaluate(()=>localStorage.getItem('aatf-2026-place')),null)
    // A kept place says nothing to somebody who follows a link, and nothing if it isn't one.
    for(const [kept,hash] of [['1000','#t=20'],['9999',''],['rubbish','']]){
      await p.evaluate(k=>localStorage.setItem('aatf-2026-place',k),kept)
      await p.goto('about:blank');await p.goto(site.url+hash);await p.waitForFunction(()=>!document.body.classList.contains('loading')&&!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:60000})
      if(hash)await p.keyboard.press('k');else await p.click('#start')
      await p.runs();await p.waitForTimeout(2500);assert.equal(await p.locator('#way').isHidden(),true,kept+hash)
    }
    return p
  },
  async cover(){
    // Whoever comes back finds the way on beside Play, clear of everything, and it starts there.
    // Everybody else has the cover without a trace of it.
    const sizes=[[1920,1080],[1440,900],[1280,720],[1366,768],[1024,600],[1024,768],[980,700],[900,700],[950,760],[844,390],[932,430],[800,360],[740,360],[667,375],[640,360],[390,844],[430,932],[360,640],[375,667],[320,568],[600,960],[820,1180],[1024,1366],[568,320],[540,320],[1100,1000]]
    const boxes=p=>p.evaluate(()=>{const box=e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]},words=e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect()}
      const line=document.querySelector('#resume'),own=line?.checkVisibility()?words(line):null,still=document.querySelector('#still img')?.getBoundingClientRect()
      const others=[...document.querySelectorAll('.seal,.invitation,#start time,#chapters button>span,#chapters button,.credit,.brand,h1,#modes button')].filter(e=>e.checkVisibility({opacityProperty:true})&&e.getBoundingClientRect().width>2).map(e=>[e.id||e.className||e.tagName+' '+e.textContent,e.matches('#chapters button')?words(e):e.getBoundingClientRect()])
      const nav=document.querySelector('#chapters')
      return {line:own&&[own.left,own.top,own.right,own.bottom],text:line?.innerText,play:box(document.querySelector('.seal')),months:[...document.querySelectorAll('#chapters button')].map(b=>b.getBoundingClientRect().width),over:nav.scrollWidth-nav.clientWidth,
        lying:own?others.filter(([,b])=>own.left<b.right-.5&&b.left<own.right-.5&&own.top<b.bottom-.5&&b.top<own.bottom-.5).map(x=>x[0]):[],picture:!own||!still||own.left>=still.right||own.right<=still.left||own.top>=still.bottom||own.bottom<=still.top}})
    for(const [width,height] of sizes){
      const phone=Math.min(width,height)<500,view={viewport:{width,height},...phone&&{isMobile:true,hasTouch:true},reducedMotion:'reduce'}
      let p=await open('',view);const before=await boxes(p);assert.equal(before.line,null);assert.equal(await p.evaluate(()=>document.body.classList.contains('returning')),false)
      if(process.env.PICTURES&&[1440,844,390].includes(width))await p.screenshot({path:process.env.PICTURES+`/cover-new-${width}.png`})
      await p.evaluate(()=>localStorage.setItem('aatf-2026-place','1405.4'));await p.reload();await p.waitForFunction(()=>!document.body.classList.contains('loading'))
      const after=await boxes(p),name=width+'x'+height
      console.log('cover',name,after.line?JSON.stringify(after.text)+' '+after.line.map(Math.round):'-','months '+Math.round(Math.min(...after.months)),'over',before.over,after.over)
      if(process.env.PICTURES)await p.screenshot({path:process.env.PICTURES+`/cover-back-${name}.png`})
      assert.deepEqual(after.play,before.play,name+' Play has moved');assert.deepEqual(after.lying,[],name);assert.ok(after.picture,name+' over the picture')
      assert.ok(after.over<=Math.max(0,before.over),name+' months cut off');assert.ok(Math.min(...after.months)>=Math.min(44,...before.months)-.5,name)
      if(width===844)assert.ok(Math.abs(after.line[0]-after.play[0])<1,name+' stands above Play')
      assert.ok(after.line,name+' has none');assert.ok(after.line[0]>=0&&after.line[2]<=width&&after.line[3]<=height,name)
      await p.context().close()
    }
    const back=async(kept,hash='')=>{const p=await open('',{},p=>p.addInitScript(k=>localStorage.setItem('aatf-2026-place',k),kept));if(hash){await p.goto('about:blank');await p.goto(site.url+hash);await p.waitForFunction(()=>!document.body.classList.contains('loading'))}return p}
    for(const [kept,hash] of [['9999',''],['20',''],['rubbish',''],['1405.4','#t=20']]){const p=await back(kept,hash);assert.equal(await p.locator('#resume').count(),0,kept+hash);await p.context().close()}
    const p=await back('1405.4');assert.equal(await p.locator('#resume').getAttribute('aria-label'),'Continue from 23:25 · November')
    // The next stop after Play for the keyboard.
    await p.locator('#start').focus();await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'resume')
    await p.keyboard.press('Enter');await p.runs();const t=await p.t();assert.ok(t>=1405.3&&t<1409,'at '+t);await p.waitForTimeout(2500)
    assert.equal(await p.locator('#way').isHidden(),true,'it is asked once');return p
  },
  async touch(){
    // September is the longest name.
    const p=await open('#t=720',{viewport:{width:390,height:844},hasTouch:true,isMobile:true})
    await p.tap('#now');await p.waitForSelector('#guide:not([hidden])')
    // Turned round, everything still lies in the page.
    for(const [width,height] of [[844,390],[320,568],[360,640],[568,320],[550,950],[950,760],[1024,1366],[390,844]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(150)
      const out=await p.evaluate(()=>[...document.querySelectorAll('#guide,#guide .shut,#guide input,#now,#share,#bar button,#modes button,#position')].filter(e=>e.checkVisibility()).filter(e=>{const b=e.getBoundingClientRect();return b.left<-.5||b.right>innerWidth+.5||b.top<-.5||b.bottom>innerHeight+.5}).map(e=>e.id||e.className))
      assert.deepEqual(out,[],width+'x'+height)
      const small=await p.evaluate(()=>[...document.querySelectorAll('#guide .shut,#guide .index button,#guide .story,#guide .foot button,#now,#share,#modes button')].filter(e=>e.checkVisibility()).filter(e=>{const b=e.getBoundingClientRect();return b.width<43.5||b.height<43.5}).map(e=>(e.id||e.textContent)+' '+Math.round(e.getBoundingClientRect().width)))
      assert.deepEqual(small,[],width+'x'+height)
      const lying=await p.evaluate(()=>{const r=[...document.querySelectorAll('#bar button,#bar time,#modes button,#now')].filter(e=>e.checkVisibility()).map(e=>[e.id,e.getBoundingClientRect()]);return r.flatMap(([a,x],i)=>r.slice(i+1).filter(([,y])=>x.left<y.right-1&&y.left<x.right-1&&x.top<y.bottom-1&&y.top<x.bottom-1).map(([b])=>a+' on '+b))})
      assert.deepEqual(lying,[],width+'x'+height)
    }
    // Where no story plays the button has another name, and the row still fits.
    for(const [t,width,height] of [[40,320,568],[40,360,640],[40,390,844],[2179.6,320,568],[2179.6,360,640],[2179.6,375,667],[720,390,844]]){
      await p.setViewportSize({width,height});await p.evaluate(t=>{location.hash='#t='+t},t);await p.still();await p.waitForTimeout(150)
      const row=await p.evaluate(()=>[...document.querySelectorAll('#play,#again,#elapsed,#info,#share')].map(e=>e.getBoundingClientRect()).map(b=>[Math.round(b.left),Math.round(b.right),Math.round(b.height)]))
      assert.ok(row.every(([a,b,h],i)=>a>=(i?row[i-1][1]-1:0)&&b<=width&&(i!==2||h<20)),width+' at '+t+' '+JSON.stringify(row))
    }
    if(await p.locator('#guide').isHidden())await p.tap('#now')
    // A tap on a story closes the list, and its words are free.
    await p.tap('#guide .story[aria-current]');await p.runs();assert.equal(await p.locator('#guide').isHidden(),true)
    // A tap beside the menu closes it, and the film plays on.
    await p.waitForTimeout(400);await p.evaluate(()=>window.dispatchEvent(new Event('pointermove')));await p.keyboard.press('l');await p.tap('#speed');await p.waitForSelector('#speeds:not([hidden])')
    await p.touchscreen.tap(200,200);assert.equal(await p.locator('#speeds').isHidden(),true);await p.waitForTimeout(500);assert.equal(await p.state(),'playing')
    return p
  },
  async loading(){
    // Several jumps before any of them is there. The last one counts, at the speed that was chosen.
    const p=await open('#t=1318');await p.keyboard.press('k');await p.runs();await p.waitForTimeout(4200)
    for(const key of ['>','>','Shift+N','Shift+N','Shift+P','n','n'])await p.keyboard.press(key)
    await p.runs();const at=await p.t(),rate=await p.evaluate(()=>track.playbackRate);assert.equal(rate,1.5)
    assert.equal(await p.locator('#now').innerText(),'December')
    assert.match(await p.locator('#way').innerText(),/^Back to 2[12]:\d\d · November$/)
    await p.waitForTimeout(3000);assert.ok(await p.t()>at+2)
    return p
  },
  async late(){
    // The page brings the controls after its cover. The film can start without them, and what is
    // pressed before they are there happens a moment later.
    if(alone){const p=await open('');assert.equal(await p.locator('#now').count(),1);return p}
    const script=/\/assets\/controls-[\w-]+\.js/;let asked=[],answer=()=>{}
    const hold=p=>p.route(script,async r=>{asked.push(r.request().url());const go=await new Promise(a=>{answer=a});return go?r.continue():r.abort()})
    let p=await open('',{reducedMotion:'reduce'},async p=>{await hold(p);await p.addInitScript(()=>new MutationObserver((_,o)=>{if(document.body&&!document.body.classList.contains('loading')&&document.querySelector('#screen')){window.stood=performance.now();o.disconnect()}}).observe(document,{subtree:true,childList:true,attributes:true}))})
    await p.waitForTimeout(1500);assert.equal(asked.length,1)
    const cover=await p.screenshot();await p.waitForTimeout(400);assert.ok(cover.equals(await p.screenshot()),'the cover moves by itself')
    answer(true);await p.waitForSelector('#now',{state:'attached'});await p.waitForTimeout(300)
    const after=await p.screenshot();if(process.env.PICTURES){writeFileSync(process.env.PICTURES+'/cover-before.png',cover);writeFileSync(process.env.PICTURES+'/cover-after.png',after)}
    assert.ok(cover.equals(after),'the cover changes when the controls arrive')
    const [stood,came]=await p.evaluate(()=>[window.stood,performance.getEntriesByType('resource').find(e=>/controls-/.test(e.name)).startTime]);assert.ok(came>=stood,came+' before '+stood)
    await p.context().close()
    asked=[];p=await open('#t=1318',{},hold);await p.keyboard.press('k');await p.runs()
    assert.equal(asked.length,1);assert.equal(await p.locator('#now').count(),0)
    await p.evaluate(()=>{location.hash='#t=905'});await p.waitForFunction(()=>+document.querySelector('#position').value<1000);await p.runs();await p.evaluate(()=>{location.hash='#t=1318'});await p.waitForFunction(()=>+document.querySelector('#position').value>=1318);await p.runs()
    for(const key of ['>','>','n','c'])await p.keyboard.press(key)
    assert.equal(await p.locator('#guide').count(),0);answer(true)
    await p.waitForSelector('#guide:not([hidden])');await p.runs();const at=await p.t();assert.ok(at>=1488&&at<1492,'at '+at)
    assert.equal(await p.evaluate(()=>track.playbackRate),1.5);await p.context().close()
    // The first request falls silent, and the next press after a while makes another. Whichever is
    // answered first, everything is there once.
    for(const order of [[0,1],[1,0]]){
      const go=[];p=await open('#t=1318',{},p=>p.route(script,async r=>{await new Promise(a=>go.push(a));await r.continue()}))
      await p.keyboard.press('c');await p.waitForTimeout(8200);assert.equal(go.length,1);await p.keyboard.press('n');await p.waitForTimeout(200);assert.equal(go.length,2)
      for(const i of order){go[i]();await p.waitForSelector('#now');await p.waitForTimeout(500);assert.deepEqual(await p.evaluate(()=>['#now','#speed','#speeds','#way'].map(q=>document.querySelectorAll(q).length)),[1,1,1,1])}
      await p.still();near(await p.t(),1488);assert.equal(await p.locator('#guide').count(),0,'what was pressed long ago is forgotten');assert.deepEqual(p.errors,[]);await p.context().close()
    }
    // The line fails once. Whoever asked hears of it, and the next press fetches them again.
    asked=[];p=await open('#t=1318',{},hold);await p.keyboard.press('?');answer(false)
    await p.waitForFunction(()=>/controls couldn’t load/.test(document.querySelector('#status').textContent))
    await p.keyboard.press('n');await p.waitForTimeout(200);assert.equal(asked.length,2);assert.notEqual(asked[0],asked[1]);answer(true)
    await p.waitForFunction(()=>+document.querySelector('#position').value>=1488);assert.equal(p.errors.length>0,true);p.errors.length=0
    return p
  },
  async old(){
    // Safari before 16.4 can't make a style sheet. Everything looks the same there: the controls, the
    // first months, both rooms, the Windmill game and "How this film was made".
    const shots=[],kept=process.env.PICTURES
    for(const old of [false,true]){
      const p=await open('#t=20',{reducedMotion:'reduce'},p=>old&&p.addInitScript(()=>{window.CSSStyleSheet=class{constructor(){throw TypeError('Illegal constructor')}}})),set=[]
      const shot=async(name,ms=700)=>{await p.waitForTimeout(ms);set.push([name,await p.screenshot()])}
      const seek=async t=>{await p.evaluate(t=>{const r=document.querySelector('#position');r.value=String(t);r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))},t);await p.still()}
      const bare=()=>p.waitForFunction(()=>![...document.querySelectorAll('dialog [data-room],#puzzle')].some(e=>e.style.opacity==='0'))
      // Until the town has unfolded, a painted picture of it lies on the desk, and that stands still too.
      // So first the desk says that it is there, and then two pictures in a row have to be nearly equal.
      const unfolded=async()=>{
        await p.waitForFunction(()=>document.querySelector('#town [data-room]')?.shadowRoot?.querySelector('.desk.live,.desk.flat'),null,{timeout:90000})
        const raw=async()=>sharp(await p.screenshot()).removeAlpha().raw().toBuffer()
        let off=Infinity
        for(let was=await raw(),since=Date.now();off>=.5;){
          assert.ok(Date.now()-since<60000,'the paper town never stands still: '+off.toFixed(2)+' steps between two pictures')
          await p.waitForTimeout(500);const now=await raw();off=was.reduce((n,v,i)=>n+Math.abs(v-now[i]),0)/now.length;was=now
          if(process.env.STEPS)console.log('old: paper town,',off.toFixed(3),'steps since the picture before')
        }
      }
      await p.keyboard.press('ArrowRight');await p.still();await shot('look back',1200)
      await p.keyboard.press('c');await p.waitForSelector('#guide:not([hidden])');await shot('list',2500);await p.keyboard.press('Escape')
      await p.click('#speed');await shot('speeds');await p.keyboard.press('Escape')
      await p.keyboard.press('?');await shot('keys');await p.keyboard.press('Escape')
      // On into the first months. Both stop well inside the same second, which the way back names.
      await seek(82);await p.keyboard.press('k');await p.runs();await p.waitForFunction(()=>+document.querySelector('#position').value>=90.4,null,{timeout:60000});await p.keyboard.press('k')
      for(const t of [100,190]){await seek(t);await shot('at '+t,1500)}
      const lead=await p.evaluate(()=>+document.querySelector('#month [data-ending]').value)
      for(const t of [lead+60,lead+150]){await seek(t);await shot('at '+Math.round(t),2500)}
      await p.keyboard.press('End');await p.still();await shot('end',2500)
      for(const [name,button,box] of [['listening room','[data-listen]','#making'],['paper town','[data-town]','#town'],['game','#challenge','#playroom']]){
        await p.evaluate(q=>[...document.querySelectorAll(q)].find(b=>!b.disabled).click(),button);await p.waitForSelector(box+'[open]')
        await p.waitForTimeout(1500);await bare();if(name==='paper town')await unfolded()
        await shot(name,1500);await p.evaluate(q=>document.querySelector(q).close(),box);await p.waitForTimeout(300)
        if(name==='listening room'){await p.evaluate(q=>[...document.querySelectorAll(q)].find(b=>!b.disabled).click(),button);await p.waitForTimeout(1500);await bare();await shot('listening room again',1500);await p.evaluate(q=>document.querySelector(q).close(),box)}
      }
      assert.deepEqual(p.errors,[])
      if(old&&!alone){
        // Without its styles the room is plain, and nothing in it grows. It can be left at any time.
        await p.route(/\.css/,r=>r.abort());const listen=()=>p.evaluate(()=>[...document.querySelectorAll('[data-listen]')].find(b=>!b.disabled).click()),leave=async()=>{await p.evaluate(()=>document.querySelector('#making').close());await p.waitForTimeout(150)}
        await listen();await leave();await listen();await p.waitForTimeout(8000)
        const [wide,across,seen]=await p.evaluate(()=>{const e=document.querySelector('#making [data-room]'),c=e.shadowRoot.querySelector('#staves');return [c.width,innerWidth,e.style.opacity]});assert.ok(wide<=across*2,wide+' wide');assert.equal(seen,'')
        p.errors.length=0;await p.unroute(/\.css/);await leave();await listen();await leave();await p.waitForTimeout(500);assert.deepEqual(p.errors,[])
      }
      shots.push(set);await p.context().close()
    }
    // The town and the game draw themselves a little differently each time, mostly in soft steps of
    // light. So one value in a thousand may differ plainly, and all together by less than two steps on average (up to 1.34 was measured between two runs).
    // Anywhere else a graphics card under load may miss a dot or two: ten values, and next to nothing on average.
    const dots=png=>sharp(png).removeAlpha().raw().toBuffer(),other=[]
    for(const [i,[name,one]] of shots[0].entries()){
      const two=shots[1][i][1]
      if(kept){writeFileSync(`${kept}/old-${name}-a.png`,one);writeFileSync(`${kept}/old-${name}-b.png`,two)}
      if(one.equals(two))continue
      const [a,b]=await Promise.all([one,two].map(dots));let far=0,all=0;assert.equal(a.length,b.length,name)
      for(let k=0;k<a.length;k++){const d=Math.abs(a[k]-b[k]);all+=d;if(d>8)far++}
      console.log(`old: ${name}, ${far} of ${a.length} values differ plainly, ${(all/a.length).toFixed(5)} steps on average`)
      const room=['paper town','game'].includes(name)
      if(far>(room?a.length/1000:10)||all>=a.length*(room?2:.001))other.push(name)
    }
    assert.deepEqual(other,[],'these pictures differ')
  },
  async links(){
    // A link to a moment, opened where the film already is. Going back and forth moves nothing.
    const p=await open('#t=1318');if(alone)return p
    const go=hash=>p.evaluate(h=>{location.hash=h},hash)
    await p.keyboard.press('k');await p.runs();await go('#t=905');await p.runs();assert.ok(await p.t()>=905&&await p.t()<908,'at '+await p.t())
    await p.keyboard.press('k');const at=await p.t()
    for(const way of ['back','forward']){await p.evaluate(w=>history[w](),way);await p.waitForTimeout(400);near(await p.t(),at,.01,way)}
    for(const bad of ['#t=','#t=soon','#else']){await go(bad);await p.waitForTimeout(150);near(await p.t(),at,.01,bad)}
    // The town's own link opens it, its door leads out, and the film stays where it was.
    await go('#town');await p.waitForSelector('#town[open]');near(await p.t(),at,.01)
    await p.evaluate(()=>document.querySelector('#town').close());await p.waitForTimeout(300)
    assert.equal(await p.evaluate(()=>location.hash),'');await p.evaluate(()=>history.back());await p.waitForTimeout(400);near(await p.t(),at,.01,'back from the town')
    await p.keyboard.press('s');await p.waitForSelector('#notes[open]');await go('#t=700');await p.still();near(await p.t(),700);assert.equal(await p.locator('#notes').getAttribute('open'),null)
    // On the cover it does what it does in a new tab.
    await p.goto('about:blank');await p.goto(site.url);await p.waitForFunction(()=>!document.body.classList.contains('loading'))
    await go('#t=800');await p.waitForFunction(()=>document.body.dataset.state==='paused'&&+document.querySelector('#position').value>=800,null,{timeout:60000})
    return p
  },
  async play(){
    // The link on AI News Daily: the film starts by itself, once. Nobody has touched this page, so
    // the browser keeps the sound back, and the first press brings it in. Playwright's questions to a
    // page count as a touch in Chrome, so the page itself is as strict here as Safari.
    if(alone)return
    const strict=p=>p.addInitScript(()=>{
      let touched=false;for(const type of ['click','keydown'])window.addEventListener(type,e=>{touched||=e.isTrusted},true)
      const {play}=HTMLMediaElement.prototype;HTMLMediaElement.prototype.play=function(){return touched?play.call(this):Promise.reject(new DOMException('Not yet','NotAllowedError'))}
    })
    const offer=p=>p.waitForFunction(()=>document.querySelector('#quiet button')&&+document.querySelector('#position').value>1&&!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:60000}),hash=p=>p.evaluate(()=>location.hash)
    const p=await open('#play',{},strict);await offer(p)
    assert.equal(await hash(p),'');assert.equal(await p.state(),'playing');assert.equal(await p.evaluate(()=>track.paused),true)
    assert.equal(await p.locator('#sound').getAttribute('aria-label'),'Enable sound')
    await p.mouse.click(640,400);await p.runs();assert.equal(await p.locator('#quiet button').count(),0);assert.equal(await p.locator('#sound').getAttribute('aria-label'),'Mute')
    await p.waitForTimeout(700);near(await p.t(),await p.evaluate(()=>track.currentTime),.1,'picture and sound')
    await p.mouse.click(640,400);assert.equal(await p.state(),'paused')
    // Clicked once more where the film is open, it starts anew. Reloaded, the page waits for a click.
    await p.evaluate(()=>{window.old=true;location.hash='#play'});await p.waitForFunction(()=>!window.old&&document.body.dataset.state==='playing',null,{timeout:60000});assert.ok(await p.t()<5);assert.equal(await hash(p),'')
    await p.reload();await p.waitForFunction(()=>!document.body.classList.contains('loading'));await p.waitForTimeout(1500);assert.equal(await p.state(),'poster')
    const calm=await open('#play',{reducedMotion:'reduce'});await calm.waitForTimeout(1500);assert.equal(await calm.state(),'poster');assert.equal(await hash(calm),'');assert.deepEqual(calm.errors,[]);await calm.context().close()
    // In the middle of the film the sound joins just the same.
    const m=await open('#play&t=1213',{},strict);await m.waitForFunction(()=>document.querySelector('#quiet button')&&+document.querySelector('#position').value>1215,null,{timeout:60000});assert.equal(await m.evaluate(()=>track.paused),true);assert.equal(await hash(m),'')
    await m.click('#quiet button');await m.runs();await m.waitForTimeout(700);const sung=await m.evaluate(()=>track.currentTime);assert.ok(sung>1215&&sung<1225,'the sound is at '+sung);near(await m.t(),sung,.1,'picture and sound');assert.equal(await m.state(),'playing');assert.deepEqual(m.errors,[]);await m.context().close()
    // By keyboard the button is one like any other, and the film has the focus afterwards.
    const k=await open('#play',{},strict);await offer(k);await k.locator('#quiet button').focus();await k.keyboard.press('Enter');await k.runs();assert.equal(await k.evaluate(()=>document.activeElement.id),'theater');assert.equal(await k.state(),'playing');assert.deepEqual(k.errors,[]);await k.context().close()
    // It lies on nothing else, in any shape of the page, also with the way back and a notice.
    for(const [width,height] of [[1440,810],[1024,600],[844,390],[667,375],[390,844],[375,667],[320,568],[600,900],[820,1180]]){
      const r=await open('#play',{viewport:{width,height},hasTouch:true},async p=>{await strict(p);await p.addInitScript(()=>localStorage.setItem('aatf-2026-place','1300.4'))});await offer(r);await r.waitForSelector('#way:not([hidden])')
      const lying=await r.evaluate(()=>{
        const out=[],q=document.querySelector('#quiet button'),a=q.getBoundingClientRect(),status=document.querySelector('#status');document.body.classList.remove('away')
        status.textContent='Loading January'
        for(const e of document.querySelectorAll('button,a,#position,#bar time,#status')){const b=e.getBoundingClientRect();if(e!==q&&e.checkVisibility({visibilityProperty:true})&&Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top))out.push(e.id||e.textContent.trim())}
        if(a.left<0||a.right>innerWidth||a.height<43.5)out.push('out')
        return out})
      assert.deepEqual(lying,[],width+'x'+height);assert.deepEqual(r.errors,[]);await r.context().close()
    }
    return p
  },
  async banner(){
    // AI News Daily reads where somebody left the film. The film and a page that stands in for the news
    // on two hosts of aatf.ai, which this browser looks for on this machine, as it does every other.
    if(alone)return
    const keys=mkdtempSync(join(tmpdir(),'keys-'));execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=aatf.ai','-keyout',keys+'/key','-out',keys+'/cert'],{stdio:'ignore'})
    const server=createServer({key:readFileSync(keys+'/key'),cert:readFileSync(keys+'/cert')},(req,res)=>{
      if(req.headers.host.startsWith('news.')){res.writeHead(200,{'content-type':'text/html'});res.end('<title>News</title>');return}
      req.pipe(request(new URL(req.url,site.url),{method:req.method,headers:req.headers},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res)}).on('error',()=>res.destroy()))
    })
    rmSync(keys,{recursive:true});await new Promise(go=>server.listen(0,'127.0.0.1',go))
    const own=await chromium.launch({channel:'chrome',args:['--host-resolver-rules=MAP * 127.0.0.1','--ignore-certificate-errors']})
    try{
      const c=await own.newContext({viewport:{width:1280,height:800}}),news=await c.newPage(),at=name=>`https://${name}.aatf.ai:${server.address().port}/`,film=at('film')
      await news.goto(at('news'));const told=()=>news.evaluate(()=>document.cookie)
      // The player keeps its place a moment later, and the other page hears of a cookie later still. Give both up to ten seconds.
      const soon=async check=>{for(const end=Date.now()+10000;;){try{return await check()}catch(e){if(Date.now()>end)throw e;await news.waitForTimeout(100)}}}
      const tells=says=>soon(async()=>assert.equal(await told(),says))
      const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message))
      const go=async(hash='')=>{await p.goto('about:blank');await p.goto(film+hash);await p.waitForFunction(()=>!document.body.classList.contains('loading')&&!document.querySelector('#screen').hasAttribute('aria-busy'),null,{timeout:60000})}
      const t=()=>p.evaluate(()=>+document.querySelector('#position').value),kept=()=>p.evaluate(()=>localStorage.getItem('aatf-2026-place')),state=()=>p.evaluate(()=>document.body.dataset.state)
      const seek=async t=>{await p.evaluate(t=>{const r=document.querySelector('#position');r.value=String(t);r.dispatchEvent(new Event('input'))},t);await p.waitForTimeout(500)}
      await go();const whole=Math.floor(await p.evaluate(()=>+document.querySelector('#position').max));await p.waitForTimeout(1500);assert.equal(await told(),'','a cover tells nothing')
      // Kept by an earlier release.
      await p.evaluate(()=>localStorage.setItem('aatf-2026-place','1300.4'));await go();await tells(`yir2026=1300.${whole}.11`)
      const [{expires,...rest}]=await c.cookies(film);assert.deepEqual(rest,{name:'yir2026',value:`1300.${whole}.11`,domain:'.aatf.ai',path:'/',httpOnly:false,secure:true,sameSite:'Lax'});near(expires,Date.now()/1000+30*86400,60)
      // Its link starts the film there by itself, once, and nothing asks for another place.
      await c.clearCookies();await p.evaluate(()=>localStorage.clear());await go('#play&t=1213');await p.waitForFunction(()=>+document.querySelector('#position').value>=1214)
      assert.equal(await p.evaluate(()=>location.hash),'');assert.ok(await t()<1218,'at '+await t());assert.equal(await state(),'playing');assert.equal(await told(),'')
      // Kept and told are the same while it plays, at a stop and after a jump.
      const same=month=>soon(async()=>{const k=await kept();assert.ok(k!==null,'a place is kept');assert.equal(await told(),`yir2026=${Math.floor(k)}.${whole}.${month}`);near(Number(k),await t(),6);return Number(k)})
      await p.waitForFunction(()=>+document.querySelector('#position').value>=1231);await same(11)
      await p.mouse.click(640,400);if(await state()==='playing')await p.mouse.click(640,400);await soon(async()=>near(await same(11),await t(),.01));await seek(1573);await soon(async()=>near(await same(12),1573,.02))
      // The end is reached, and before January nothing changes.
      await p.keyboard.press('End');await p.waitForTimeout(500);await tells('yir2026=done');assert.equal(await kept(),null)
      await seek(20);assert.equal(await told(),'yir2026=done');await seek(100);await soon(async()=>near(await same(1),100,.02))
      // From the beginning, also with a place that is kept. Then the film offers that place itself.
      await go('#play');await p.waitForSelector('#way:not([hidden])');assert.ok(await t()<8);assert.match(await p.locator('#way').innerText(),/^Continue from 1:40/);await tells(`yir2026=100.${whole}.1`)
      await go('#play&t=20');await p.waitForFunction(()=>+document.querySelector('#position').value>=22);assert.equal(await p.locator('#way').isHidden(),true)
      await go('#play&t=99999');await p.waitForFunction(()=>+document.querySelector('#position').value>1);assert.ok(await t()<8);assert.equal(await p.evaluate(()=>location.hash),'')
      await go('#t=1213');await p.waitForTimeout(800);assert.equal(await state(),'paused');near(await t(),1213,.01);assert.deepEqual(errors,[])
    }finally{await own.close();server.closeAllConnections();server.close()}
    // On any other host there is no cookie.
    const p=await open('',{},p=>p.addInitScript(()=>localStorage.setItem('aatf-2026-place','1300.4')));assert.equal(await p.locator('#resume').count(),1);assert.equal(await p.evaluate(()=>document.cookie),'');return p
  },
  async edges(){
    const p=await open('#t=1318'),open_=()=>p.evaluate(()=>document.querySelectorAll('dialog[open],#guide:not([hidden])').length),focus=()=>p.evaluate(()=>document.activeElement.id)
    await p.keyboard.press('k');await p.runs()
    // Held down, a key opens once.
    await p.keyboard.down('c');await p.waitForSelector('#guide:not([hidden])');for(let i=0;i<5;i++)await p.keyboard.down('c');assert.equal(await open_(),1);await p.keyboard.up('c')
    // R with the list open keeps the bar.
    await p.waitForTimeout(2200);await p.keyboard.press('r');await p.runs();assert.equal(await p.evaluate(()=>document.body.classList.contains('away')),false)
    // Whoever chose with the keyboard goes on from the film, and the picture gets clean again.
    await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');await p.runs();assert.equal(await focus(),'theater')
    await p.waitForTimeout(2400);assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('#bar')).opacity),'0')
    await p.keyboard.press('Tab');assert.notEqual(await focus(),'theater')
    await p.keyboard.down('?');for(let i=0;i<4;i++)await p.keyboard.down('?');await p.keyboard.up('?');await p.waitForSelector('#keys[open]');assert.equal(await p.locator('#keys').count(),1);await p.keyboard.press('Escape')
    // The other button of the mouse closes the list, and the next click is a click.
    await p.mouse.move(400,300);await p.click('#now');await p.waitForSelector('#guide:not([hidden])');await p.mouse.click(400,300,{button:'right'})
    assert.equal(await p.locator('#guide').isHidden(),true);const was=await p.state();await p.mouse.click(400,300);await p.waitForFunction(w=>document.body.dataset.state!==w,was,{timeout:2000})
    // Nothing lies over the end.
    await p.evaluate(()=>{const r=document.querySelector('#position');r.value=String(+r.max-3);r.dispatchEvent(new Event('input'))});await p.still()
    if(await p.state()!=='playing')await p.keyboard.press('k');await p.runs();await p.keyboard.press('c');await p.waitForSelector('#guide:not([hidden])')
    await p.waitForFunction(()=>document.body.dataset.state==='end',null,{timeout:20000});assert.equal(await p.locator('#guide').isHidden(),true)
    return p
  },
  async full(){
    // The way back stands in fullscreen as well, and leads back.
    const p=await open('#t=1318');await p.locator('#expand').click();await p.waitForFunction(()=>document.fullscreenElement)
    await p.keyboard.press('k');await p.runs();await p.waitForTimeout(4200);await p.keyboard.press('Shift+N')
    await p.waitForFunction(()=>{const e=document.querySelector('#way button'),r=e.getBoundingClientRect();return document.fullscreenElement&&r.width&&getComputedStyle(e.parentNode).opacity==='1'&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))},null,{timeout:8000})
    await p.locator('#way button').click();await p.still();const t=await p.t();assert.ok(t>=1318&&t<1330,'at '+t)
    return p
  },
  async after(){
    // What follows the year is remembered as well, under its name in the list, and leads back.
    let last
    for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:568}]){
      const phone=viewport.width<700,p=last=await open('#t=1318',{viewport,isMobile:phone,hasTouch:phone})
      const jump=t=>p.evaluate(t=>{const r=document.querySelector('#position');r.value=String(t);r.dispatchEvent(new Event('input'))},t)
      const {parts,end}=await p.evaluate(()=>({end:+document.querySelector('#position').max,parts:[...document.querySelector('#month').options].map(o=>+o.value)}))
      const closing=parts.at(-1)
      for(const [from,name] of [[closing+5,/ · The year turns to 2027$/],[closing+90,/ · (?!December|End)\S.+/]]){
        await jump(from);await p.still();if(await p.state()!=='playing')await p.keyboard.press('k');await p.runs();await p.waitForTimeout(4200)
        await jump(700);await p.still();assert.match(await p.locator('#way').innerText(),name)
        const [button,text]=await p.evaluate(()=>{const b=document.querySelector('#way button'),r=document.createRange();r.selectNodeContents(b);return [b,r].map(x=>{const q=x.getBoundingClientRect();return [q.left,q.top,q.right,q.bottom]})})
        assert.ok(button[2]<=viewport.width&&text[0]>=button[0]&&text[1]>=button[1]&&text[2]<=button[2]&&text[3]<=button[3],JSON.stringify([button,text]))
        if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/after-'+viewport.width+'-'+Math.round(from)+'.png'})
        await p.locator('#way button').click();await p.still();const t=await p.t();assert.ok(t>=from&&t<from+12,'at '+t)
      }
      // The end is no such place.
      await jump(end-8);await p.still();if(await p.state()!=='playing')await p.keyboard.press('k');await p.runs();await p.waitForTimeout(4200)
      await jump(700);await p.still();assert.ok(await p.locator('#way').isHidden())
      if(viewport.width!==320)await p.context().close()
    }
    return last
  },
  async apart(){
    // What opens over the film never lies on something else. First a click on the rail: the picture
    // goes, and the way back is there while the mouse still rests. It moves on, and they change over.
    let p=await open('#t=1318');await p.keyboard.press('k');await p.runs();await p.waitForTimeout(4200)
    const seen=()=>p.evaluate(()=>['#peek','#way'].map(q=>{const e=document.querySelector(q),s=getComputedStyle(e);return !e.hidden&&s.visibility==='visible'&&+s.opacity>0}))
    const rail=await p.locator('#position').boundingBox(),x=rail.x+200,y=rail.y+rail.height/2
    await p.mouse.move(x,y-200);await p.waitForTimeout(300)
    await p.mouse.move(x,y);assert.deepEqual(await seen(),[true,false]);await p.mouse.down();await p.mouse.up();await p.waitForTimeout(300)
    assert.deepEqual(await seen(),[false,true],'after the click');await p.mouse.move(x+3,y);assert.deepEqual(await seen(),[false,true],'a hand that rests')
    await p.mouse.move(x+40,y);assert.deepEqual(await seen(),[true,false],'along the rail');await p.mouse.move(x,y-200);await p.waitForTimeout(300);assert.deepEqual(await seen(),[false,true],'beside it')
    await p.context().close()
    // The scrubber's picture is one card before its sheet is there, and nothing moves when it comes.
    if(!alone){
      const held=[];p=await open('#t=1318',{},p=>p.route(/peek\/\d+/,async r=>{await new Promise(a=>held.push(a));await r.continue()}))
      await p.mouse.move(x,y);await p.waitForTimeout(300)
      const card=()=>p.evaluate(()=>{const c=document.querySelector('#peek canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,all=new Set();for(let i=0;i<d.length;i+=4)all.add(d[i]<<16|d[i+1]<<8|d[i+2]);return {boxes:['p','canvas','span'].map(q=>{const b=document.querySelector('#peek '+q).getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]}),shown:getComputedStyle(c).visibility,colours:all.size}})
      const bare=await card(),[head,shot,time]=bare.boxes;assert.equal(bare.colours,1);assert.equal(bare.shown,'visible');assert.ok(held.length)
      assert.ok(shot[1]-head[3]>=0&&shot[1]-head[3]<8&&time[1]-shot[3]>=0&&time[1]-shot[3]<8,JSON.stringify(bare.boxes))
      if(process.env.PICTURES)await p.screenshot({path:process.env.PICTURES+'/card.png'})
      for(const go of held)go();await p.waitForFunction(()=>{const c=document.querySelector('#peek canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return d.some((v,i)=>i>3&&v!==d[i%4])})
      assert.deepEqual((await card()).boxes,bare.boxes);await p.context().close()
    }
    // The list and the settings.
    p=await open('#t=1318');await p.keyboard.press('c')
    for(const [width,height] of [[1280,720],[1280,800],[1440,900],[1920,1080],[2560,1440],[950,760],[844,390],[932,430],[667,375]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(150)
      const [top,settings,tall]=await p.evaluate(()=>{const g=document.querySelector('#guide').getBoundingClientRect(),m=document.querySelector('#modes');return [g.top,getComputedStyle(m).visibility==='visible'?m.getBoundingClientRect().bottom:-1,g.height]})
      console.log('apart',width+'x'+height,'list',Math.round(top),'settings',Math.round(settings),'height',Math.round(tall))
      if(height>520)assert.ok(settings>0&&top-settings>=12,width+'x'+height+' '+(top-settings))
      else assert.equal(settings,-1,width+'x'+height)
      if(process.env.PICTURES)await p.screenshot({path:process.env.PICTURES+`/list-${width}.png`})
    }
    await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('#modes')).visibility),'visible')
    return p
  },
  async turned(){
    // Whoever turns the phone with the list open finds it where it was: at the story that plays, at
    // the one they had scrolled or gone to, or with what they had searched for.
    let last
    for(const [width,height] of [[844,390],[390,844],[667,375],[375,667],[320,568],[820,1180],[1366,1024]]){
      const p=last=await open('#t=1318',{viewport:{width,height},isMobile:true,hasTouch:true}),name=width+'x'+height
      const look=()=>p.evaluate(()=>{const g=document.querySelector('#guide'),list=g.querySelector('.list'),low=getComputedStyle(list).overflowY==='visible',box=(low?g:list).getBoundingClientRect(),top=low?g.querySelector('.head').getBoundingClientRect().bottom:box.top,middle=(top+box.bottom)/2
        const rows=[...g.querySelectorAll('.story:not([hidden])')].map(e=>[e.querySelector('.when').textContent,e.getBoundingClientRect(),e]).filter(([,r])=>r.height),far=r=>Math.abs((r.top+r.bottom)/2-middle)
        return {middle:rows.reduce((a,b)=>far(b[1])<far(a[1])?b:a)[0],seen:rows.filter(([,r])=>r.top>=top-1.5&&r.bottom<=box.bottom+1.5).map(x=>x[0]),current:g.querySelector('[aria-current].story .when').textContent,focus:document.activeElement.querySelector?.('.when')?.textContent,scrolled:(low?g:list).scrollTop,found:rows.length,asked:g.querySelector('input').value}})
      const scroll=y=>p.evaluate(y=>{const g=document.querySelector('#guide'),l=g.querySelector('.list');(getComputedStyle(l).overflowY==='visible'?g:l).scrollTop+=y},y)
      const turn=async back=>{await p.setViewportSize(back?{width,height}:{width:height,height:width});await p.waitForTimeout(300);return look()}
      const both=async(what,story)=>{for(const back of [false,true]){const now=await turn(back);assert.ok(now.seen.includes(story),`${name} ${what}, turned ${back?'back':'once'}: ${story} is not among ${now.seen}`)}return look()}
      await p.tap('#now');await p.waitForSelector('#guide:not([hidden])');await p.waitForTimeout(200)
      const first=await look();assert.ok(first.seen.includes(first.current),name+' opens elsewhere');await both('as it opens',first.current)
      await scroll(-4000);await p.waitForTimeout(250);const away=await look();assert.ok(!away.seen.includes(away.current));await both('scrolled away',away.middle)
      // A larger page on the way shows the current story as well, which doesn't make it the place.
      if(width===844){
        await p.locator('#guide .story[aria-current]').evaluate(e=>e.scrollIntoView({block:'center'}));await scroll(-300);await p.waitForTimeout(250)
        const near=await look();await p.setViewportSize({width,height:900});await p.waitForTimeout(250);const large=await look()
        assert.ok(!near.seen.includes(near.current)&&large.seen.includes(near.current)&&large.seen.includes(near.middle),name+' close by')
        const then=await turn();assert.ok(then.seen.includes(near.middle),`${name} close by: ${near.middle} is not among ${then.seen}`);await turn(true)
        await scroll(-4000);await p.waitForTimeout(250);away.middle=(await look()).middle
      }
      // A turn may stop on the way for a moment, at a size that fits neither.
      for(const [w,h] of [[Math.round((width+height)/2),200],[height,width]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(250)}
      const slow=await look();assert.ok(slow.seen.includes(away.middle),`${name} in two steps: ${away.middle} is not among ${slow.seen}`);await turn(true)
      await scroll(-1e6);await p.waitForTimeout(250);assert.equal((await turn()).scrolled,0,name+' at the top');await turn(true)
      // A search with many answers, at its top and further down.
      await p.fill('#guide input','openai');await p.waitForTimeout(200);const some=await look();assert.ok(some.found>10)
      let now=await turn();assert.deepEqual([now.asked,now.found,now.scrolled],['openai',some.found,0],name+' search');await turn(true)
      await scroll(700);await p.waitForTimeout(250);const deep=await look();now=await both('in a search',deep.middle);assert.deepEqual([now.asked,now.found],['openai',some.found])
      // By key: the story that has the focus.
      await p.fill('#guide input','');await p.locator('#guide .story[aria-current]').focus();for(let i=0;i<9;i++)await p.keyboard.press('ArrowDown')
      await p.waitForTimeout(250);const gone=await look();assert.ok(gone.focus&&gone.focus!==gone.current&&gone.seen.includes(gone.focus));now=await both('by key',gone.focus);assert.equal(now.focus,gone.focus)
      console.log('turned',name,'ok');await p.context().close()
    }
    // Early in the film the list stands at its top with the current story in view.
    for(const [width,height] of [[390,844],[375,667],[844,390]]){
      const p=last=await open('#t=40',{viewport:{width,height},isMobile:true,hasTouch:true}),seen=()=>p.evaluate(()=>{const g=document.querySelector('#guide').getBoundingClientRect(),h=document.querySelector('#guide .head').getBoundingClientRect(),r=document.querySelector('#guide .story[aria-current]').getBoundingClientRect();return r.top>=h.bottom-1.5&&r.bottom<=g.bottom+1.5})
      await p.tap('#now');await p.waitForSelector('#guide:not([hidden])');await p.waitForTimeout(250);assert.ok(await seen(),width+' early')
      for(const [w,h] of [[height,width],[width,height]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(300);assert.ok(await seen(),width+'x'+height+' early, at '+w)}
      if(width!==844)await p.context().close()
    }
    return last
  },
  async guests(){
    // Beside a guest film the way into its page and the way back stand apart, and both can be tapped.
    let last
    for(const [width,height] of [[390,844],[320,568],[768,1024],[1024,1366]]){
      const p=last=await open('#t=1318',{viewport:{width,height},isMobile:true,hasTouch:true})
      await p.keyboard.press('k');await p.runs();await p.waitForTimeout(4200)
      await p.evaluate(()=>{const r=document.querySelector('#position');r.value='2169.2';r.dispatchEvent(new Event('input'))});await p.waitForFunction(()=>document.querySelector('.beside.here'),null,{timeout:60000});await p.evaluate(()=>window.dispatchEvent(Object.assign(new Event('pointermove'),{pointerType:'mouse'})));await p.waitForTimeout(1000)
      const seen=await p.evaluate(()=>['#way button','.beside.here'].map(q=>{const e=document.querySelector(q),b=e.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return [b.top,b.bottom,e.contains(hit)]}))
      if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/beside-'+width+'.png'})
      assert.ok(seen.every(x=>x[2])&&(seen[0][1]<=seen[1][0]||seen[1][1]<=seen[0][0]),width+' '+JSON.stringify(seen))
      if(width!==1024)await p.context().close()
    }
    return last
  },
  async still(){
    // Without motion nothing slides, and everything works.
    const p=await open('#t=1318',{reducedMotion:'reduce'})
    await p.keyboard.press('c');await p.waitForSelector('#guide:not([hidden])')
    assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('#guide')).animationName),'none')
    await p.keyboard.press('Enter');await p.runs();return p
  },
  async ways(){
    // Everything the list leads to beside the stories.
    const p=await open('#t=100');await p.keyboard.press('/');await p.waitForSelector('#guide:not([hidden])')
    for(const [asked,least] of [['city that answered',1],['fourteen lines',1],['how this film was made',1],['credits',1],['year turns',1]]){
      await p.fill('#guide input',asked);assert.ok(await p.locator('#guide .story:visible').count()>=least,asked)
    }
    await p.fill('#guide input','year turns');await p.keyboard.press('Enter');await p.runs()
    assert.equal(await p.locator('#now').innerText(),'Ending');return p
  },
  async code(){
    // The way to the code, at the end and beside a picture being drawn. Without an address (src/code.ts)
    // there is none, and nothing in its place. GitHub itself isn't asked.
    const link='[data-code]',shape=q=>q.evaluate(()=>{
      const all=[...document.querySelectorAll('#drawing :is(a,button,input)')].filter(e=>e.checkVisibility()).map(e=>[e.id||e.tagName,e.getBoundingClientRect()]),bad=[]
      all.forEach(([a,r],i)=>{
        if(r.left<0||r.top<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5)bad.push(a+' is cut off')
        if(a==='A'&&r.height<44)bad.push('the link is only '+r.height+' high')
        for(const [b,s] of all.slice(i+1))if(Math.min(r.right,s.right)-Math.max(r.left,s.left)>1&&Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>1)bad.push(a+' over '+b)
      })
      return bad
    })
    const leads=async(q,at)=>{
      const [tab]=await Promise.all([q.context().waitForEvent('page'),at.click()]);await tab.waitForLoadState()
      assert.equal(tab.url(),code);assert.equal(await tab.evaluate(()=>window.opener),null);await tab.close()
    }
    let last
    for(const [width,height] of [[1280,800],[550,950],[390,844],[375,667],[844,390],[320,568]]){
      const phone=Math.min(width,height)<500,where=width+'x'+height,q=await open('#t=535',{viewport:{width,height},isMobile:phone,hasTouch:phone,reducedMotion:'reduce'})
      if(code)await q.context().route(code,r=>r.fulfill({contentType:'text/html',body:'<title>The code</title>'}))
      await q.waitForTimeout(600);await q.keyboard.press('d');await q.waitForSelector('#drawing')
      assert.equal(await q.locator('#drawing a').count(),code?1:0);assert.deepEqual(await shape(q),[],where)
      if(process.env.SHOTS)await q.screenshot({path:process.env.SHOTS+'/drawn-'+where+'.png'})
      if(code){
        assert.match(await q.locator('#drawing p').innerText(),/ ms on this device\s+Read the code on GitHub/)
        const at=q.locator('#drawing '+link);await q.locator('#undraw').focus();await q.keyboard.press('Tab')
        assert.equal(await at.evaluate(e=>e===document.activeElement&&getComputedStyle(e).outlineStyle),'solid','the focus is seen')
        await leads(q,at);assert.equal(await q.state(),'paused');near(await q.t(),535,.01)
      }else assert.match(await q.locator('#drawing p').innerHTML(),/ ms on this device<\/span>$/)
      if(await q.locator('#undraw').count())await q.click('#undraw')
      await q.waitForSelector('#drawing',{state:'detached'})
      await q.evaluate(()=>{const p=document.querySelector('#position');p.value=p.max;p.dispatchEvent(new Event('input'))})
      await q.waitForSelector('#after:not([hidden])',{timeout:90000});await q.still();await q.waitForTimeout(1200)
      assert.equal(await q.locator('#after ul:last-of-type>li').count(),code?4:3)
      if(process.env.SHOTS)await q.screenshot({path:process.env.SHOTS+'/end-'+where+'.png'})
      if(code){await leads(q,q.locator('#after '+link));assert.equal(await q.state(),'end')}
      if(last)assert.deepEqual(last.errors,[]),await last.context().close()
      last=q
    }
    return last
  },
  async drawing(){
    // The paused picture is drawn once more, and afterwards it is the same to the last dot.
    const p=await open('#t=1512'),asked=[];p.on('request',r=>asked.push(r.url()))
    const held=()=>p.evaluate(async()=>{const c=document.querySelector('#screen'),{data}=c.getContext('2d').getImageData(0,0,c.width,c.height);return [...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].join()})
    const opened=()=>p.waitForSelector('#drawing'),shut=()=>p.waitForSelector('#drawing',{state:'detached'}),rail=p.locator('#drawing input')
    await p.waitForSelector('#draw');await p.waitForTimeout(600)
    const before=await held(),told=await p.evaluate(()=>performance.getEntriesByType('resource').map(r=>r.name).filter(n=>/\/drawing-/.test(n)))
    assert.deepEqual(told,[],'nobody has it before asking')
    await p.click('#draw');await opened()
    if(!alone)assert.equal(asked.filter(u=>/\/drawing-/.test(u)).length,1)
    assert.equal(await p.locator('#bar').isVisible(),false);assert.equal(await p.locator('#modes').isVisible(),false)
    const count=async()=>Number((await p.locator('#drawing output').innerText()).split(' ')[0].replaceAll(',',''))
    await p.waitForTimeout(1200);const early=await count();await p.waitForTimeout(3500);assert.ok(await count()>early,'it goes on')
    assert.match(await p.locator('#drawing p').innerText(),/The film draws it in [\d.]+ ms on this device/)
    // By hand it stops, goes back and forth, and says where it is.
    await p.keyboard.press('Home');await p.waitForTimeout(100);assert.equal(await rail.inputValue(),'0')
    await p.keyboard.press('PageUp');await p.keyboard.press('ArrowRight');await p.waitForTimeout(100);near(Number(await rail.inputValue()),120,1)
    assert.match(await rail.getAttribute('aria-valuetext'),/^[\d,]+ of [\d,]+ steps$/)
    await p.waitForTimeout(500);near(Number(await rail.inputValue()),120,1)
    const {x,y,width,height}=await rail.boundingBox();await p.mouse.click(x+width*.7,y+height/2);await p.waitForTimeout(100);near(Number(await rail.inputValue()),700,12)
    // It goes on from there, comes to its end and stays, for somebody has had it in hand.
    await p.click('#draws');await p.waitForFunction(()=>document.querySelector('#drawing input').value==='1000',null,{timeout:9000});await p.waitForTimeout(3200)
    assert.equal(await p.locator('#draws').getAttribute('aria-label'),'Draw it again')
    await p.click('#undraw');await shut();await p.waitForTimeout(400)
    assert.equal(await held(),before,'the same picture');assert.equal(await p.state(),'paused');near(await p.t(),1512,.01)
    assert.equal(await p.locator('.drawn').count(),0);assert.equal(await p.evaluate(()=>document.activeElement.id),'draw')
    // D opens and closes it. Left alone it goes by itself, and the film plays on from the same place.
    await p.keyboard.press('d');await opened();await p.keyboard.press('d');await shut();assert.equal(await held(),before)
    await p.keyboard.press('d');await opened();await p.evaluate(()=>document.activeElement.blur());await p.waitForSelector('#drawing',{state:'detached',timeout:20000});assert.equal(await held(),before)
    await p.keyboard.press('k');await p.runs();assert.equal(await p.locator('#draw').isVisible(),false)
    // While the film plays, D stops it first. A new size of the page closes the drawing.
    await p.keyboard.press('d');await opened();assert.equal(await p.state(),'paused')
    await p.setViewportSize({width:1000,height:700});await shut();await p.waitForTimeout(300);assert.equal(await p.locator('.drawn').count(),0)
    // Without motion the finished picture stands, and only a hand moves it.
    const q=await open('#t=1512',{reducedMotion:'reduce'});await q.click('#draw');await q.waitForSelector('#drawing');await q.waitForTimeout(900)
    assert.equal(await q.locator('#drawing input').inputValue(),'1000');await q.keyboard.press('ArrowLeft');await q.waitForTimeout(100);assert.equal(await q.locator('#drawing input').inputValue(),'980')
    assert.deepEqual(q.errors,[]);await q.context().close()
    // The last picture of the credits is one surface on the graphics card. Whoever asks is told so,
    // at once, and it isn't prepared again for that.
    const last=await open('#t='+(await p.evaluate(()=>+document.querySelector('#position').max)-6)),box=last.locator('#status')
    await last.evaluate(()=>{window.again=0;addEventListener('backdropready',()=>window.again++,true)})
    await last.waitForTimeout(600);await last.keyboard.press('d')
    await last.waitForFunction(()=>document.querySelector('#status').textContent,null,{timeout:4000}).catch(()=>assert.fail('nobody says why nothing is drawn'))
    assert.match(await box.textContent(),/painted in one go/);assert.equal(await last.evaluate(()=>window.again),0);assert.equal(await last.locator('#draw').isVisible(),false)
    assert.deepEqual(last.errors,[]);await last.context().close()
    // At the calendar's rims a card rounds differently the second time, and it is shown all the same.
    // Without one of its dots, dark or pale, without its thin line, or with something 2 dots further it is not.
    for(const viewport of [{width:1280,height:800},{width:390,height:844}])for(const harm of ['none','dot','pale','line','dot aside','seven aside']){
      const r=await open('#t=628',{viewport})
      await r.evaluate(harm=>{
        const own=CanvasRenderingContext2D.prototype,fill=own.fill,ink={dot:'#286465',pale:'#cca577',line:'#bc854c',seven:'#88362b'}[harm.split(' ')[0]];window.harmed=0
        let last
        own.fill=function(...a){
          // The first of the dots alone, each time the picture is played.
          const first=last!==this.fillStyle;if(this.canvas.classList?.contains('drawn'))last=this.fillStyle
          if(!this.canvas.classList?.contains('drawn')||this.fillStyle!==ink||!first)return fill.apply(this,a)
          window.harmed++
          if(!harm.endsWith('aside'))return
          const {a:m,b,c,d,e,f}=this.getTransform();this.save();this.setTransform(m,b,c,d,e+2,f);fill.apply(this,a);this.restore()
        }
      },harm)
      await r.waitForTimeout(600);await r.keyboard.press('d')
      const is=await r.waitForFunction(()=>document.querySelector('#drawing')?'shown':document.querySelector('#status').textContent,null,{timeout:9000}).then(h=>h.jsonValue())
      if(harm==='none')assert.equal(is,'shown',viewport.width+'');else assert.match(is,/can’t be shown/,viewport.width+' '+harm)
      assert.equal(await r.evaluate(()=>window.harmed>0),harm!=='none',harm);assert.deepEqual(r.errors,[]);await r.context().close()
    }
    // Nothing lies on anything else, in any shape of the page.
    for(const [width,height] of [[1280,800],[1376,970],[970,1322],[844,390],[390,844],[320,568]])for(const t of [1512,2169.2]){
      const r=await open('#t='+t,{viewport:{width,height},hasTouch:true});if(t>2000)await r.waitForSelector('.beside.here',{timeout:60000})
      const lying=await r.evaluate(()=>{const r=[...document.querySelectorAll('#draw,#bar button,#bar time,#modes button,#now,.beside.here,#position')].filter(e=>e.checkVisibility({visibilityProperty:true})).map(e=>[e.id||e.className,e.getBoundingClientRect()]),d=r.find(([id])=>id==='draw')?.[1];return !d?['no button']:r.filter(([id,b])=>id!=='draw'&&d.left<b.right-1&&b.left<d.right-1&&d.top<b.bottom-1&&b.top<d.bottom-1).map(([id])=>id).concat(d.left<0||d.right>innerWidth||d.height<43.5?['out']:[])})
      assert.deepEqual(lying,[],width+'x'+height+' at '+t)
      // What the player has to say stands above it, also with the way back beside it.
      const over=await r.evaluate(()=>{const status=document.querySelector('#status'),way=document.querySelector('#way'),was=way.hidden,out=[]
        for(const back of [false,true]){way.hidden=!back;status.textContent='Sound unavailable. Playback will continue silently.'
          const a=status.getBoundingClientRect()
          for(const e of document.querySelectorAll('button,a,#position')){const b=e.getBoundingClientRect();if(e.checkVisibility({visibilityProperty:true})&&Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top))out.push(e.id||e.textContent.trim())}
        }
        status.textContent='';way.hidden=was;return out})
      assert.deepEqual(over,[],'the notice, '+width+'x'+height+' at '+t)
      await r.context().close()
    }
    return p
  }
}
for(const [name,run] of Object.entries(tests)){
  if(only&&only!==name)continue
  try{const p=await run();if(p){assert.deepEqual(p.errors,[]);await p.context().close()}console.log('ok',name)}catch(e){bad++;console.log('NOT',name,e.stack.split('\n').slice(0,6).join('\n'))}
}
await browser.close();await site.close();process.exit(bad?1:0)
