import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'
import {soon} from '../tools/soon.mjs'
import {pieces} from '../tools/ending/apart.mjs'
import {pages} from '../tools/previously-film.mjs'
import at from '../src/previously/times.json' with {type:'json'}

// The hosted page brings its player and the look back at last year first, and the months while
// those are on the screen. Without a browser: a canvas that writes down what is drawn, and
// pictures and scripts that arrive when we say so.
// As Vite does it: a file as text, and TypeScript that is more than types.
registerHooks({load(url,context,next){
  const path=new URL(url),text=()=>readFileSync(path,'utf8')
  if(path.search==='?raw')return {format:'module',shortCircuit:true,source:'export default '+JSON.stringify(text())}
  if(/\/src\/.*\.ts$/.test(path.pathname))return {format:'module',shortCircuit:true,source:stripTypeScriptTypes(text(),{mode:'transform'})}
  return next(url,context)
}})
const settled=async()=>{for(let i=0;i<9;i++)await new Promise(r=>setImmediate(r))}
const manifest=Object.fromEntries([...['near','later','month'].map(n=>'part/'+n+'.webp'),...pages].map(n=>[n,[n,100]]))
let drawn=[],asked=[],state='poster',busy=null,position=0,replies=[]
const pen=()=>new Proxy({},{
  get:(o,k)=>k in o?o[k]:k==='canvas'?{width:1280,height:720}:(...a)=>{
    drawn.push([k,...a.map(x=>typeof x==='object'&&x?x.src??x.constructor.name:x)].join(' '))
    return k==='measureText'?{width:a[0].length*8,actualBoundingBoxAscent:9,actualBoundingBoxDescent:3}:k.startsWith('create')?{addColorStop(){}}:k==='getTransform'?new DOMMatrix():undefined
  },
  set:(o,k,v)=>{o[k]=v;drawn.push(k+'='+(typeof v==='object'?v?.constructor?.name:v));return true}
})
const paper=()=>({width:300,height:150,style:{},getContext:pen,addEventListener(){},setAttribute(){},relList:{supports:()=>true}})
const head=[]
Object.assign(globalThis,{
  window:{devicePixelRatio:1},location:{search:'',hash:'',href:'https://film.test/'},devicePixelRatio:1,
  DOMMatrix:class{constructor(){Object.assign(this,{a:1,b:0,c:0,d:1,e:0,f:0})}},OffscreenCanvas:class{constructor(){return paper()}},Path2D:class{constructor(){return new Proxy({},{get:()=>()=>{}})}},
  document:{
    head:{append:link=>{head.push(link);link.onload?.();queueMicrotask(()=>link.onload?.())}},createElement:paper,
    body:{dataset:{get state(){return state}}},fonts:{load:async()=>{}},
    getElementById:id=>id==='screen'?{getAttribute:()=>busy}:{get value(){return String(position)}},
    querySelector:s=>s.includes('film-audio')?{content:'./score.m4a'}:s.includes('film-cels')?{content:JSON.stringify(manifest)}:
      s.includes('film-months')?{content:'./assets/months-1.js'}:s.includes('film-rewind')?{}:null},
  Image:class{complete=false;naturalWidth=900;naturalHeight=600;set src(v){this.url=v;asked.push(v)}get src(){return this.url??''}
    decode(){return this.wait??=new Promise(r=>{this.arrive=()=>{this.complete=true;r()}})}},
  fetch:(url,o)=>new Promise((go,fail)=>replies.push({url,...o,here:()=>go({ok:true,headers:new Headers(),body:{getReader:()=>({read:async()=>({done:true})})}}),fail:()=>fail(Error('offline'))}))
})
globalThis.HTMLImageElement=Image
const {later,loadCels,need,openAt,reserve,scene,prependScenes}=await import('../src/overture/stream.ts')
const {still}=await import('../src/previously/timeline.ts')

test('Where the months may hold up the page for a moment, the look back really stands still',async()=>{
  const {Article,loadArticle}=await import('../src/previously/article.ts')
  const article=new Article(await loadArticle()),c=pen()
  article.layout(c,1280,720)
  const look=t=>{drawn=[];article.opening(c,1280,720,t,false);return drawn.join('\n')}
  let spans=0,first,moved=0
  for(let n=0;n<=Math.round(at.exit*60);n++){
    const t=n/60
    if(!still(t)){first=undefined;continue}
    // Drawn once before, because a layer that is kept from then on is only built the first time.
    if(first===undefined){look(t);first=look(t);spans++}
    assert.equal(look(t),first,'something moves at '+t.toFixed(3))
  }
  assert.equal(spans,3)
  for(const t of [4.6,8,16,17.5])if(look(t)!==look(t+1/60))moved++
  assert.equal(moved,4)
})

test('A place behind the prologue waits for the months, and they join on their own clock',async()=>{
  const {near,later:far,month}=await loadCels('part',['near','later','month'])
  let bring,tries=0
  prependScenes(32)
  scene(-1,[]);scene(0,[near]);scene(20,[far])
  later(32,()=>{tries++;return new Promise((go,fail)=>{bring={go,fail}})})
  assert.equal(tries,1)
  // What comes before them doesn't wait.
  const start=need(0,()=>{});near.arrive();await start
  // The next picture is on its way. That counts as missing for somebody who measures again.
  far.src='x'
  assert.deepEqual(reserve(0,100,false).buffer,[])
  assert.deepEqual(reserve(0,100,false,[far]).buffer,[])
  // One try fails: whoever wanted it hears about it, and the next one asks again.
  const lost=need(40,()=>{});bring.fail(Error('offline'));await assert.rejects(lost,/offline/)
  let there=false
  const wanted=openAt(42,()=>{});wanted.then(()=>{there=true})
  assert.equal(tries,2)
  await settled();assert.equal(there,false)
  // The scenes of a month say when they start in their own film. One that lies before it is dropped.
  scene(-1,[near]);scene(10,[month])
  bring.go();await settled()
  assert.ok(asked.some(url=>url.includes('month')));assert.equal(there,false)
  month.arrive();await settled();assert.equal(there,true)
})

test('The months come behind the first pictures, and never start while something moves',async()=>{
  const {unseen,script}=await import('../src/previously/ahead.ts')
  const tick=()=>new Promise(r=>setTimeout(r,150))
  assert.equal(script,'https://film.test/assets/months-1.js')
  assert.deepEqual(head.map(l=>[l.rel,l.as,l.fetchPriority,l.href.split('/').at(-1).split('?')[0]]),[['preload','image','low','happy-new-year.jpg'],['preload','image','low','looking-ahead.jpg']])
  let ran=false;const go=unseen().then(()=>{ran=true})
  await tick();assert.equal(replies.length,1);assert.equal(replies[0].priority,'low')
  // Play is pressed before they are here.
  state='playing';position=8;replies[0].here()
  await tick();assert.equal(ran,false);assert.equal(head.length,2)
  position=at.endScroll+.1;await go;assert.equal(head.at(-1).rel,'modulepreload')
  // Play first: the pictures of last year have the line until the page has nearly gone by.
  replies=[];position=5;ran=false;const second=unseen().then(()=>{ran=true})
  await tick();assert.equal(replies.length,0)
  position=at.endScroll-1;await tick();assert.equal(replies.length,1)
  // Somebody jumps to September. Nothing is worth waiting for any more.
  position=900;busy='true';replies[0].here();await second
  replies=[];const third=unseen();await tick();assert.equal(replies[0].priority,'high')
  replies[0].fail();await assert.rejects(third,/offline/)
  // The first picture of the opening comes at 32. If they are late, a moving picture is no reason to wait.
  busy=null;position=at.exit+1;replies=[];const last=unseen();await tick();replies[0].here();await last
})

test('What the page scrolls past is drawn once before, as large as it is there, and the months leave the standing title to it',async()=>{
  const {moving}=await import('../src/previously/ahead.ts'),{Article}=await import('../src/previously/article.ts')
  const {spread}=await import('../src/overture/stream.ts')
  const picture=Object.assign(new Image(),{src:'one.jpg'}),article=new Article({june:picture}),c=pen()
  article.layout(c,1280,720)
  const drawing=()=>drawn.filter(line=>line.startsWith('drawImage one.jpg'))
  drawn=[];spread(article.unpack(1280,720,[picture,picture]));assert.equal(drawing().length,2)
  const [,,,,wide,high]=drawing()[0].split(' ').map(Number)
  // Another size would be scaled again on the page.
  assert.ok(Math.abs(wide-Math.min(700,article.width-54)*Math.min(1280/article.width,720/636))<.01);assert.ok(Math.abs(high-wide*600/900)<.01)
  // One between two frames.
  let frames=0;drawn=[]
  await spread(article.unpack(1280,720,[picture,picture,picture]),async()=>{assert.equal(drawing().length,frames++)})
  assert.equal(drawing().length,3)
  assert.ok(still(at.title+.6));for(let t=0;t<at.endScroll;t+=.05)assert.ok(moving(t),String(t))
})

test('Where the page scrolls fastest on a narrow screen its body text gets paler, its headlines and pictures never',async()=>{
  const {Article,loadArticle}=await import('../src/previously/article.ts'),article=new Article(await loadArticle()),c=pen()
  article.calendar={draw(){}};globalThis.innerWidth=1280;globalThis.matchMedia=()=>({matches:false})
  // The ink of every word and picture on the moving page, in the order they are drawn.
  const inks=(w,h,t)=>{
    article.layout(c,w,h);article.motion=undefined
    let ink=1;const kept=[],seen={text:[],head:[],picture:[]},page=new Proxy({canvas:{width:w,height:h}},{
      get:(o,k)=>k in o?o[k]:k==='globalAlpha'?ink:k==='save'?()=>kept.push(ink):k==='restore'?()=>{ink=kept.pop()}:
        k==='fillText'?()=>seen[+/(\d+)px/.exec(o.font)[1]>=20?'head':'text'].push(ink):k==='drawImage'?()=>seen.picture.push(ink):k.startsWith('create')?()=>({addColorStop(){}}):()=>{},
      set:(o,k,v)=>{if(k==='globalAlpha')ink=v;else o[k]=v;return true}})
    article.motion=page;article.opening(t<at.rewind?page:c,w,h,t,false);article.motion=undefined
    return seen
  }
  const full=list=>list.every(a=>a===1)
  for(const [w,h] of [[720,1280],[960,720],[1280,720],[1560,720]]){
    let palest=1,heads=0,pictures=0
    for(let t=at.startScroll+.1;t<at.endScroll-.1;t+=.05){
      const {text,head,picture}=inks(w,h,t);palest=Math.min(palest,...text)
      heads+=head.length;pictures+=picture.length;assert.ok(full(head)&&full(picture),`${w}x${h} at ${t}`)
    }
    assert.ok(heads>9&&pictures>9)
    if(w/h>1.55)assert.equal(palest,1);else assert.ok(palest<.6&&palest>.4,`${w}x${h}: ${palest}`)
    // Where it slows down to be read, the ink is back.
    const slow=inks(w,h,at.endScroll-.4).text;assert.ok(slow.length&&full(slow),`${w}x${h}`)
    // Behind the cover it comes in as one sheet with its headlines.
    const {text,head}=inks(w,h,at.reveal+.15),all=new Set([...text,...head]);assert.ok(text.length&&all.size===1&&text[0]>0&&text[0]<1,`${w}x${h}: ${[...all]}`)
  }
})

test('Months that arrive at the size the page already has leave the picture on the screen',async()=>{
  const {Film}=await import('../src/overture/film.ts')
  let emptied=0
  const frame={w:300,h:150,get width(){return this.w},set width(v){this.w=v;emptied++},get height(){return this.h},set height(v){this.h=v;emptied++}}
  const film=Object.assign(Object.create(Film.prototype),{frame,c:pen()})
  film.resize(1280,720);assert.deepEqual([frame.w,frame.h],[1280,720]);assert.ok(film.shade)
  emptied=0;film.resize(1280,720);assert.equal(emptied,0)
  film.resize(720,1280);assert.deepEqual([frame.w,frame.h],[720,1280])
})

test('What only the months can open says so until they are there',async()=>{
  const buttons=readFileSync('december.html','utf8').match(/<button data-listen[^>]*>/g)
  assert.equal(buttons.length,2);for(const button of buttons)assert.match(button,/ disabled>$/)
  const all=buttons.map(()=>({disabled:true})),room={querySelector:()=>({attachShadow:()=>({})})},{document}=globalThis
  globalThis.CSSStyleSheet=class{replaceSync(){}}
  globalThis.document={getElementById:()=>room,querySelectorAll:()=>all}
  try{(await import('../src/astra/score/credits.ts')).listeningRoom()}finally{globalThis.document=document}
  for(const button of all){assert.equal(button.disabled,false);assert.equal(typeof button.onclick,'function')}
})

test('An early press wakes the sound at once and leaves the button loading',()=>{
  const words={data:'Loading film'},heard=[],button={disabled:true,dataset:{},querySelector:s=>s==='.invitation'?{firstChild:words}:null},sound={play:async()=>{heard.push('play')},pause(){heard.push('pause')}}
  runInNewContext(readFileSync('src/overture/early.js','utf8'),{URLSearchParams,location:{hash:''},window:{addEventListener(){}},document:{getElementById:id=>({start:button,soundtrack:sound})[id],querySelector:()=>({})}})
  assert.equal(button.disabled,false);assert.deepEqual(heard,[]);assert.equal(words.data,'Loading film')
  button.onclick()
  assert.equal(words.data,'Starting film')
  assert.deepEqual(heard,['play','pause']);assert.equal(button.disabled,true);assert.ok('pressed' in button.dataset)
})

// The hosted page while the film's script is on its way.
function waiting(hash='',{calm=false,stuck=false}={}){
  const words={firstChild:{data:'Loading film'},textContent:'Loading film'},status={textContent:''},script={src:'https://2026.aatf.ai/film/1/assets/december-A1.js'}
  const marks=new Set(),button={disabled:true,dataset:{},querySelector:()=>words},sound={play:async()=>{},pause(){}},heard=new Set(),reloads=[]
  const page={URLSearchParams,window:{addEventListener:(name,f)=>{assert.equal(name,'error');heard.add(f)},removeEventListener:(name,f)=>heard.delete(f)},location:{hash,pathname:'/',search:'',reload:()=>reloads.push(1)},addresses:[],matchMedia:()=>({matches:calm}),
    history:{state:{film:true},replaceState(state,_,to){if(stuck)throw Error('Too often');page.addresses.push([state,to])}},
    document:{body:{classList:marks},getElementById:id=>({start:button,soundtrack:sound,status,position:{max:'2349.6'}})[id],querySelector:s=>s==='script[type="module"]'?script:null}}
  runInNewContext(readFileSync('src/overture/early.js','utf8'),page)
  const mistake=name=>runInNewContext('new '+name+'("no")',page)
  return {words,status,script,button,marks,heard,reloads,addresses:page.addresses,error:(filename,name='SyntaxError')=>{for(const f of [...heard])f({filename,error:mistake(name)})}}
}

test('The link to #play presses Play by itself, once: the address has forgotten it before anything else',()=>{
  const p=waiting('#play')
  assert.deepEqual(p.addresses,[[{film:true},'/']]);assert.equal(p.button.dataset.pressed,'link');assert.equal(p.words.firstChild.data,'Starting film')
  // Whoever presses while the film loads is heard as well, and has its sound for certain.
  assert.equal(p.button.disabled,false);p.button.onclick();assert.equal(p.button.dataset.pressed,'');assert.equal(p.button.disabled,true)
  // Less motion: the cover, and still no marker in the address. Without a history the film starts all the same.
  const calm=waiting('#play',{calm:true});assert.equal(calm.addresses.length,1);assert.equal('pressed' in calm.button.dataset,false);assert.equal(calm.words.firstChild.data,'Loading film')
  assert.equal(waiting('#play',{stuck:true}).button.dataset.pressed,'link')
  for(const hash of ['','#t=905','#t=905&play','#town','#player']){const other=waiting(hash);assert.deepEqual(other.addresses,[]);assert.equal('pressed' in other.button.dataset,false)}
  // A second to start at. One that the film doesn't have, or that is none, means its beginning.
  for(const [hash,at] of [['#play&t=1213','1213'],['#play&t=1213.5','1213.5'],...['','0','-5','2349.6','99999','soon','1e3','NaN'].map(t=>['#play&t='+t]),['#play&other=1']]){
    const there=waiting(hash);assert.equal(there.button.dataset.at,at,hash);assert.equal(there.button.dataset.pressed,'link');assert.equal(there.addresses[0][1],'/',hash)
  }
  const still=waiting('#play&t=1213',{calm:true});assert.equal(still.button.dataset.at,'1213');assert.equal('pressed' in still.button.dataset,false)
  // And if the film doesn't arrive, there is a way to reload.
  p.script.onerror();assert.equal(p.words.textContent,'Reload film');assert.equal(p.button.disabled,false)
})

test('A film’s script that never comes, or that the browser can’t read, leaves a way to reload',()=>{
  for(const fail of [p=>p.script.onerror(),p=>p.error(p.script.src)])for(const pressed of [false,true]){
    const p=waiting();if(pressed)p.button.onclick()
    fail(p)
    assert.equal(p.words.textContent,'Reload film');assert.equal(p.button.disabled,false)
    assert.equal(p.status.textContent,'The film couldn’t load. Try reloading the page.')
    assert.deepEqual([...p.marks],['lost'])
    assert.deepEqual(p.reloads,[]);p.button.onclick();assert.deepEqual(p.reloads,[1])
  }
  // The player says the same when the film can't start.
  const player=readFileSync('src/overture/player.ts','utf8')
  for(const words of ['Reload film','The film couldn’t load. Try reloading the page.'])assert.ok(player.includes("'"+words+"'"))
  // Its settings have no pictures then: the page puts them away, by the same mark from both.
  assert.ok(player.includes("document.body.classList.add('lost')"))
})

test('Without the film nothing stands on the cover that needs it',()=>{
  const css=readFileSync('src/overture/opening.css','utf8')
  assert.match(css,/\n\.lost #modes\{visibility:hidden\}\n@media\(scripting:none\)\{#modes,#start\{visibility:hidden\}\}\n/)
  // The server allows no style in the page itself.
  assert.match(readFileSync('worker/film.mjs','utf8'),/default-src 'self'/);assert.doesNotMatch(readFileSync('december.html','utf8'),/<style/)
})

test('A film’s script that is only slow, and mistakes elsewhere, change nothing on the page',()=>{
  const p=waiting(),press=p.button.onclick
  const same=()=>{assert.equal(p.button.onclick,press);assert.equal(p.words.textContent,'Loading film');assert.equal(p.status.textContent,'');assert.equal(p.marks.size,0)}
  // Another script, and a mistake while the film's own runs.
  p.error('https://2026.aatf.ai/film/2/assets/controls-B2.js');p.error('');p.error(p.script.src,'TypeError');same()
  // It has come at last. From then on nobody listens any more.
  p.script.onload();assert.equal(p.heard.size,0);p.error(p.script.src);same()
})

test('The page hears a press before the film’s script runs, and names the sound once',()=>{
  const page='<head>\n  <script type="module" crossorigin src="./assets/film.js"></script>\n</head><body><button id="start" disabled></button></body>'
  const whole=soon(page,'audio/score.m4a','assets/early.js')
  assert.ok(whole.indexOf('src="./assets/early.js"')<whole.indexOf('type="module"'))
  assert.match(whole,/<script defer fetchpriority="high" src=/)
  assert.equal(whole.split('src="./audio/score.m4a"').length,2)
  assert.ok(whole.indexOf('id="soundtrack"')>whole.indexOf('id="start"'))
  // The site's rules turn away every script that is written into the page.
  assert.doesNotMatch(whole,/<script(?![^>]*\bsrc=)/)
  assert.throws(()=>soon('<body></body>','a','b'),/Expected one/)
})

test('Each script only leans on those that are there before it',t=>{
  const folder=mkdtempSync(join(tmpdir(),'soon-'));t.after(()=>rmSync(folder,{recursive:true}))
  const put=(months,ending)=>{writeFileSync(folder+'/months-1.js',months);writeFileSync(folder+'/ending-1.js',ending);writeFileSync(folder+'/ending-1.css','a{}')}
  put('import{a}from"./film-1.js"','import{a}from"./film-1.js";import{b}from"./months-1.js"')
  assert.deepEqual(pieces(folder,'./assets/film-1.js'),{months:'assets/months-1.js',script:'assets/ending-1.js',style:'assets/ending-1.css'})
  put('import{a}from"./ending-1.js"','import{a}from"./film-1.js"')
  assert.throws(()=>pieces(folder,'./assets/film-1.js'),/months-1\.js should lean/)
})
