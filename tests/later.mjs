import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'

const tick=()=>new Promise(go=>setImmediate(go))
// A page of the site: the cover stands, and `fetched` counts how often the script was asked for.
async function page(t,{state='poster',hash='',loading=false,waiting=[],site=true}={}){
  const marks=[],timers=[],classes=new Set(loading?['loading']:[]),rail={said:'',setAttribute(_,v){this.said=v}}
  const window=new EventTarget(),before={setTimeout:globalThis.setTimeout,clearTimeout:globalThis.clearTimeout,performance:globalThis.performance};let clock=0
  Object.assign(globalThis,{window,location:{hash,search:'',href:'https://film.test/',reload(){film.reloads++}},
    history:{state:null,replaceState(state){this.state=state;marks.push(state)}},
    document:{body:{dataset:{state},classList:{contains:c=>classes.has(c)}},getElementById:()=>rail,
      querySelectorAll:()=>[],
      querySelector:s=>site&&s.includes('film-audio')?{content:'score.m4a'}:null},
    // Time only passes when the test says so.
    performance:{now:()=>clock},
    setTimeout:(go,ms)=>{const timer=[ms,go];timers.push(timer);return timer},clearTimeout:timer=>{if(timers.includes(timer))timers.splice(timers.indexOf(timer),1)}})
  t.after(()=>{Object.assign(globalThis,before);for(const name of ['window','location','history','document'])delete globalThis[name]})
  const {later}=await import('../src/overture/later.ts?'+Math.random())
  const heard=[],said=[],asked=[];let made=0
  const late={at:t=>({when:'Jan 1',title:'At '+t}),ready:jump=>heard.push(['ready',jump]),
    key(e){assert.equal(e.defaultPrevented,false);heard.push([e.key,e.shiftKey]);e.preventDefault()},shut:()=>heard.push(['shut']),
    join:()=>({second:t=>heard.push(['second',t]),moved:(a,b)=>heard.push(['moved',a,b])})}
  const own=later(before=>new Promise((come,fail)=>asked.push({before,come:()=>come(()=>{made++;return late}),fail:()=>fail(Error('offline'))})),site)
  const film={time:()=>7,length:100,message:text=>said.push(text),reloads:0,seek:t=>heard.push(['seek',t]),show(){}}
  const key=(key,more={})=>{const e=Object.assign(new Event('keydown',{cancelable:true}),{key,shiftKey:false,repeat:false,...more});window.dispatchEvent(e);return e}
  globalThis.KeyboardEvent=class extends Event{constructor(type,{key,shiftKey,repeat,...rest}){super(type,rest);Object.assign(this,{key,shiftKey,repeat})}}
  return {own,film,key,heard,said,asked,rail,marks,classes,window,
    // Whatever is due within so many milliseconds.
    async wait(most=60){clock+=most;for(const timer of timers.filter(([ms])=>ms<=most)){timers.splice(timers.indexOf(timer),1);timer[1]()}await tick()},timers,made:()=>made}
}

test('the cover stands before the controls are asked for, and the pictures behind Play come first',async t=>{
  const p=await page(t,{loading:true});p.own.join(p.film)
  await p.wait();await p.wait();assert.equal(p.asked.length,0)
  p.classes.delete('loading');await p.wait();assert.equal(p.asked.length,1)
  p.asked[0].come();await tick();assert.deepEqual(p.heard,[['second',7]])
})
test('Play and a link ask for them at once',async t=>{
  const p=await page(t,{loading:true});p.own.join(p.film);await p.wait()
  document.body.dataset.state='playing';await p.wait();assert.equal(p.asked.length,1)
  const q=await page(t,{loading:true,hash:'#t=90'});q.own.join(q.film);await q.wait();assert.equal(q.asked.length,1)
  assert.deepEqual(q.marks,[{film:true}])
})
test('the single file has them from the start',async t=>{
  const p=await page(t,{loading:true,site:false});assert.equal(p.asked.length,1)
  p.asked[0].come();await tick();p.own.join(p.film);const e=p.key('n');assert.equal(e.defaultPrevented,true)
  assert.deepEqual(p.heard,[['n',false]])
})
test('what is pressed before they are there works a moment later, once and in its order',async t=>{
  const p=await page(t,{state:'playing'}),jump=()=>{};p.own.ready(jump);const own=p.own.join(p.film)
  own.second(12);own.moved(1,2);assert.equal(p.rail.said,'12 seconds of 100');assert.equal(p.own.at(3),undefined)
  assert.equal(p.key('N',{shiftKey:true}).defaultPrevented,true);p.key('l');p.key('c')
  // The player keeps its own keys, and nothing is taken from a shortcut of the browser.
  assert.equal(p.key('k').defaultPrevented,false);assert.equal(p.key('c',{metaKey:true}).defaultPrevented,false)
  await tick();assert.equal(p.asked.length,1);assert.deepEqual(p.heard,[])
  p.asked[0].come();await tick()
  assert.deepEqual(p.heard,[['ready',jump],['second',7],['N',true],['l',false],['c',false]])
  // The player listens after it, so that S closes the list before Sources opens.
  const order=[];p.window.addEventListener('keydown',()=>order.push(p.heard.at(-1)[0]));p.key('j');assert.deepEqual(order,['j']);assert.deepEqual(p.heard.at(-1),['j',false]);assert.equal(p.heard.length,6)
  own.second(8);own.moved(8,90);assert.deepEqual(p.heard.slice(-2),[['second',8],['moved',8,90]]);assert.equal(p.own.at(3).title,'At 3')
})
test('if they don’t come, only somebody who asked for them hears of it, and they are asked for again',async t=>{
  const error=console.error;console.error=()=>{};t.after(()=>{console.error=error})
  const p=await page(t,{state:'playing'});p.own.join(p.film);await p.wait()
  p.asked[0].fail();await tick();assert.deepEqual(p.said,[])
  p.key('?');assert.equal(p.asked.length,2);assert.equal(p.asked[1].before,1)
  p.asked[1].fail();await tick();assert.deepEqual(p.said,['The controls couldn’t load. Try again.'])
  await p.wait(7999);assert.equal(p.asked.length,2);await p.wait(8000);assert.equal(p.asked.length,3)
  p.asked[2].come();await tick();assert.deepEqual(p.heard,[['second',7]],'the key of long ago is forgotten')
})
test('a request that falls silent is made again for the next press or a new line, and only one answer counts',async t=>{
  const p=await page(t,{state:'playing'});p.own.join(p.film);await p.wait();p.key('c');await p.wait(7000);p.key('c');assert.equal(p.asked.length,1)
  await p.wait(1000);p.key('n');assert.equal(p.asked.length,2);assert.equal(p.asked[1].before,1);p.key('l');assert.equal(p.asked.length,2)
  p.window.dispatchEvent(new Event('online'));assert.equal(p.asked.length,3)
  p.asked[1].come();await tick();p.asked[0].come();p.asked[2].fail();const error=console.error;console.error=()=>{};await tick();console.error=error
  assert.equal(p.made(),1);assert.deepEqual(p.heard,[['second',7],['n',false],['l',false]],'without what was pressed long ago');assert.deepEqual(p.said,[])
  await p.wait(1e9);p.window.dispatchEvent(new Event('online'));assert.equal(p.asked.length,3)
})
test('after a silent request the newest one decides, and a click or a jump asks as well',async t=>{
  const error=console.error;console.error=()=>{};t.after(()=>{console.error=error})
  const p=await page(t,{state:'playing'}),own=p.own.join(p.film);await p.wait();assert.equal(p.asked.length,1)
  const click=()=>p.window.dispatchEvent(new Event('click'))
  click();own.moved(1,90);assert.equal(p.asked.length,1);await p.wait(8000);click();assert.equal(p.asked.length,2);click();assert.equal(p.asked.length,2)
  await p.wait(8000);own.moved(90,300);assert.equal(p.asked.length,3)
  p.key('n');p.asked[1].fail();await tick();assert.deepEqual(p.said,[]);assert.equal(p.timers.length,0)
  p.asked[2].fail();await tick();assert.equal(p.said.length,1);assert.equal(p.timers.length,1)
  for(let i=3;i<6;i++){p.key('n');p.asked[i].fail();await tick();assert.equal(p.said.length,i-1)}
  await p.wait(8000);assert.equal(p.asked.length,7);p.asked[6].come();await tick();assert.equal(p.made(),1)
})
test('however often it fails, the pauses stay between eight seconds and ten minutes',async t=>{
  const error=console.error;console.error=()=>{};t.after(()=>{console.error=error})
  const p=await page(t,{state:'playing'});p.own.join(p.film);await p.wait();p.asked[0].fail();await tick()
  for(let i=1;i<=25;i++){p.key('l');assert.equal(p.asked.length,i+1);p.asked[i].fail();await tick();assert.deepEqual(p.timers.map(x=>x[0]),[8000])}
  const pauses=[]
  for(let i=26;i<51;i++){const [[ms]]=p.timers;pauses.push(ms);await p.wait(ms);assert.equal(p.asked.length,i+1);p.asked[i].fail();await tick()}
  assert.deepEqual(pauses.slice(0,8),[8000,16000,32000,64000,128000,256000,512000,600000]);assert.ok(pauses.slice(8).every(ms=>ms===600000))
})
test('a link to a moment needs none of them',async t=>{
  const go=(p,hash,state=null)=>{location.hash=hash;history.state=state;p.window.dispatchEvent(new Event('hashchange'))}
  const p=await page(t,{state:'playing'});p.own.join(p.film);await p.wait();go(p,'#t=905');assert.deepEqual(p.heard,[['seek',905]]);assert.deepEqual(history.state,{film:true})
  for(const [hash,state] of [['#t=700',{film:true}],['#t='],['#t=soon'],['#town'],['']])go(p,hash,state)
  assert.equal(p.heard.length,1);p.asked[0].come();await tick();go(p,'#t=5');assert.deepEqual(p.heard.slice(-2),[['shut'],['seek',5]]);assert.equal(p.film.reloads,0)
  const q=await page(t,{});q.own.join(q.film);go(q,'#t=905');assert.equal(q.film.reloads,1);assert.deepEqual(q.heard,[])
  // One to the film from its beginning opens it anew wherever it is, and going back to it doesn't.
  for(const state of ['playing','poster']){const r=await page(t,{state});r.own.join(r.film);go(r,'#play',{film:true});assert.equal(r.film.reloads,0);go(r,'#play');assert.equal(r.film.reloads,1);go(r,'#play&t=5');assert.equal(r.film.reloads,2);assert.deepEqual(r.heard,[])}
})
test('a browser that can’t run them asks less and less often',async t=>{
  const error=console.error;console.error=()=>{};t.after(()=>{console.error=error})
  const p=await page(t,{state:'playing'});p.own.join(p.film);await p.wait()
  const pauses=[]
  for(let i=0;i<4;i++){p.asked[i].fail();await tick();assert.equal(p.timers.length,1);const [[ms]]=p.timers;pauses.push(ms);await p.wait(ms);assert.equal(p.asked.length,i+2)}
  assert.deepEqual(pauses,[8000,16000,32000,64000])
})
test('a browser that can’t make a sheet gets the styles as one rule of a sheet it has',async t=>{
  const before=globalThis.CSSStyleSheet,rules=['a{}'],own={cssRules:rules,insertRule:(rule,at)=>{rules.splice(at,0,rule);return at},deleteRule:at=>rules.splice(at,1)}
  globalThis.document={styleSheets:[own,{get cssRules(){throw Error('not there yet')},insertRule(){throw Error('not there yet')}}],adoptedStyleSheets:[1]}
  t.after(()=>{globalThis.CSSStyleSheet=before;delete globalThis.document})
  const {wear}=await import('../src/overture/wear.ts')
  globalThis.CSSStyleSheet=class{constructor(){throw TypeError('Illegal constructor')}}
  wear('b{}');const off=wear(['@page{}','d{}']);assert.deepEqual(rules,['a{}','@media all{b{}}','@page{}','d{}']);off();assert.deepEqual(rules,['a{}','@media all{b{}}']);assert.equal(document.adoptedStyleSheets.length,1)
  globalThis.CSSStyleSheet=class{replaceSync(text){this.text=text}}
  const back=wear(['c{}','e{}']);assert.equal(document.adoptedStyleSheets[1].text,'c{}e{}');back();assert.deepEqual(document.adoptedStyleSheets,[1]);assert.equal(rules.length,2)
  for(const file of ['controls.css','guide/guide.css','../windmill/game.css','../breakdown/panel.css','../../tools/astra/score.css'])assert.doesNotMatch(readFileSync(new URL('../src/overture/'+file,import.meta.url),'utf8'),/@(?:import|charset)/)
})
test('styles can be made early and put on later, before the others of their kind',async t=>{
  const before=globalThis.CSSStyleSheet
  globalThis.document={styleSheets:[],adoptedStyleSheets:[1]}
  t.after(()=>{globalThis.CSSStyleSheet=before;delete globalThis.document})
  const {laid}=await import('../src/overture/wear.ts')
  globalThis.CSSStyleSheet=class{replaceSync(text){this.text=text}}
  const on=laid('a{}');assert.deepEqual(document.adoptedStyleSheets,[1]);on();assert.equal(document.adoptedStyleSheets[0].text,'a{}');assert.equal(document.adoptedStyleSheets[1],1)
  // Such a sheet has no place of its own from which a file beside it could be found.
  assert.equal(laid('a{background:url(b.webp)}'),undefined);assert.equal(laid('@import "b.css";'),undefined)
  globalThis.CSSStyleSheet=class{constructor(){throw TypeError('Illegal constructor')}}
  assert.equal(laid('a{}'),undefined)
})
test('every style that a script brings goes through the same helper',()=>{
  const files=readdirSync(new URL('../src',import.meta.url),{recursive:true}).filter(f=>f.endsWith('.ts')&&f!==join('overture','wear.ts'))
  for(const file of files)assert.doesNotMatch(readFileSync(new URL('../src/'+file,import.meta.url),'utf8'),/new CSSStyleSheet|adoptedStyleSheets/,file)
})
test('the film’s own script brings none of them along',()=>{
  const seen=new Set(),todo=[resolve('src/december/player.ts')]
  for(let file;file=todo.pop();){
    if(seen.has(file))continue
    seen.add(file)
    for(const [,types,from] of readFileSync(file,'utf8').matchAll(/^(?:import|export)\s+(type\s)?[^'"]*?from\s*['"](\.[^'"]+\.ts)['"]/gm))if(!types)todo.push(resolve(dirname(file),from))
  }
  assert.ok(seen.has(resolve('src/overture/later.ts'))&&seen.has(resolve('src/overture/player.ts')))
  for(const name of ['december/controls','december/parts','overture/controls','overture/places','overture/guide/open'])assert.ok(!seen.has(resolve('src/'+name+'.ts')),name)
})
