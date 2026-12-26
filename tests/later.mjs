import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dirname,resolve} from 'node:path'

const tick=()=>new Promise(go=>setImmediate(go))
// A page of the site: the cover stands, and `fetched` counts how often the script was asked for.
async function page(t,{state='poster',hash='',loading=false,waiting=[],site=true}={}){
  const marks=[],timers=[],classes=new Set(loading?['loading']:[]),rail={said:'',setAttribute(_,v){this.said=v}}
  const window=new EventTarget(),before={setTimeout:globalThis.setTimeout}
  Object.assign(globalThis,{window,location:{hash,search:'',href:'https://film.test/'},
    history:{state:null,replaceState(state){this.state=state;marks.push(state)}},
    document:{body:{dataset:{state},classList:{contains:c=>classes.has(c)}},getElementById:()=>rail,
      querySelector:s=>site&&s.includes('film-audio')?{content:'score.m4a'}:null},
    // Time only passes when the test says so.
    setTimeout:(go,ms)=>{timers.push([ms,go]);return timers.length}})
  t.after(()=>{Object.assign(globalThis,before);for(const name of ['window','location','history','document'])delete globalThis[name]})
  const {later}=await import('../src/overture/later.ts?'+Math.random())
  const heard=[],said=[],asked=[]
  const late={at:t=>({when:'Jan 1',title:'At '+t}),ready:jump=>heard.push(['ready',jump]),
    key(e){assert.equal(e.defaultPrevented,false);heard.push([e.key,e.shiftKey]);e.preventDefault()},link:()=>heard.push(['link',history.state]),
    join:()=>({second:t=>heard.push(['second',t]),moved:(a,b)=>heard.push(['moved',a,b])})}
  const own=later(failed=>new Promise((come,fail)=>asked.push({failed,come:()=>come(late),fail:()=>fail(Error('offline'))})),site)
  const film={time:()=>7,length:100,message:text=>said.push(text)}
  const key=(key,more={})=>{const e=Object.assign(new Event('keydown',{cancelable:true}),{key,shiftKey:false,repeat:false,...more});window.dispatchEvent(e);return e}
  globalThis.KeyboardEvent=class extends Event{constructor(type,{key,shiftKey,repeat,...rest}){super(type,rest);Object.assign(this,{key,shiftKey,repeat})}}
  return {own,film,key,heard,said,asked,rail,marks,classes,window,
    async wait(){for(const [,go] of timers.splice(0))go();await tick()},timers}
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
  p.window.dispatchEvent(new Event('hashchange'))
  await tick();assert.equal(p.asked.length,1);assert.deepEqual(p.heard,[])
  p.asked[0].come();await tick()
  assert.deepEqual(p.heard,[['ready',jump],['second',7],['N',true],['l',false],['c',false],['link',null]])
  // The player listens after it, so that S closes the list before Sources opens.
  const order=[];p.window.addEventListener('keydown',()=>order.push(p.heard.at(-1)[0]));p.key('j');assert.deepEqual(order,['j']);assert.deepEqual(p.heard.at(-1),['j',false]);assert.equal(p.heard.length,7)
  own.second(8);own.moved(8,90);assert.deepEqual(p.heard.slice(-2),[['second',8],['moved',8,90]]);assert.equal(p.own.at(3).title,'At 3')
})
test('if they don’t come, only somebody who asked for them hears of it, and they are asked for again',async t=>{
  const error=console.error;console.error=()=>{};t.after(()=>{console.error=error})
  const p=await page(t,{state:'playing'});p.own.join(p.film);await p.wait()
  p.asked[0].fail();await tick();assert.deepEqual(p.said,[])
  p.key('?');assert.equal(p.asked.length,2);assert.equal(p.asked[1].failed,1)
  p.asked[1].fail();await tick();assert.deepEqual(p.said,['The controls couldn’t load. Try again.'])
  await p.wait();assert.equal(p.asked.length,3)
  p.asked[2].come();await tick();assert.deepEqual(p.heard,[['second',7]],'the key of long ago is forgotten')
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
