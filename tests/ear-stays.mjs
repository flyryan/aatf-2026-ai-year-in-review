import test from 'node:test'
import assert from 'node:assert/strict'

// One small 3D canvas listens for Safari's graphics process. WebKit lets a page have only so many of
// them and takes the one that was used least recently, for good: no event ever says that it is back.
// On December 28 the film stopped getting its pictures ready after some jumps, and would not have
// noticed a real stop any more.
let clock=0,most=4
const made=[],alive=()=>made.filter(c=>!c.lost)
class Canvas extends EventTarget{
  getContext(kind){
    if(this.gl)return this.gl
    if(refusing)return null
    const oldest=alive().sort((a,b)=>a.used-b.used)[0]
    if(alive().length>=most)take(oldest)
    made.push(this);this.kind=kind;this.used=++clock
    return this.gl={COLOR_BUFFER_BIT:1,clear:()=>{this.used=++clock},getError:()=>0,isContextLost:()=>!!this.lost}
  }
}
let refusing=false
const say=(c,kind)=>c.dispatchEvent(new Event(kind,{cancelable:true}))
const take=c=>{c.lost=true;queueMicrotask(()=>say(c,'webglcontextlost'))}
globalThis.document=Object.assign(new EventTarget(),{hidden:false,createElement:()=>new Canvas()})
const {emptied,graphics,guard,heed}=await import('../src/overture/kept.ts')
const log=[];emptied(()=>log.push('forgotten'));guard(()=>log.push('away'),()=>log.push('back'))
const ears=()=>made.filter(c=>c.kind==='webgl'),wait=ms=>new Promise(go=>setTimeout(go,ms))
const scene=()=>{const c=new Canvas();graphics(c,{});return c}
const everything=what=>{const all=alive();for(const c of all)c.lost=true;for(const c of all)say(c,'webglcontextlost');if(what==='and back')for(const c of all){c.lost=false;say(c,'webglcontextrestored')}}

test('the canvas that listens is never the one that was used least recently',async()=>{
  for(let i=0;i<12;i++)scene()
  await wait(0)
  assert.ok(!ears()[0].lost);assert.equal(made.filter(c=>c.lost).length,9);assert.deepEqual(log,[])
})
test('if it is taken all the same, a new one listens, and nothing is painted again',async()=>{
  take(ears()[0]);await wait(700)
  assert.equal(ears().length,2);assert.ok(!ears()[1].lost)
  assert.deepEqual(log,['away','back'],'nobody forgets what is still there')
})
test('whoever loses a 3D canvas alone hears of it and can ask for another',async()=>{
  const said=[],one=new Canvas();graphics(one,{},()=>said.push('taken'))
  take(one);await wait(700);assert.deepEqual(said,['taken'])
  const two=new Canvas();graphics(two,{},()=>said.push('stop'));log.length=0;everything('and back');await wait(700)
  assert.deepEqual(said,['taken'],'a stop is no such thing: the canvas comes back');assert.deepEqual(log,['away','forgotten','back'])
})
test('that holds if all of them were taken at once, too, and the one that listens with them',async()=>{
  const said=[],one=new Canvas();graphics(one,{},()=>said.push('taken'));log.length=0
  for(let i=0;i<most;i++)new Canvas().getContext('webgl2')
  await wait(1000);assert.deepEqual(said,[],'it might still be a stop')
  await wait(3500);assert.deepEqual(said,['taken']);assert.deepEqual(log,['away','forgotten','back']);assert.ok(!ears().at(-1).lost)
})
test('the new one hears a real stop as the first one did',async()=>{
  log.length=0;everything('and back')
  assert.deepEqual(log,['away','forgotten','back'])
  await wait(700);assert.equal(ears().length,3);assert.equal(log.length,3,'and once only')
})
test('a stop after which nothing is heard ends all the same, and then everything counts as empty',async()=>{
  log.length=0;everything()
  await wait(1000);assert.deepEqual(log,['away'],'no other canvas works: nobody says that nothing has happened')
  // A canvas from after the stop is no proof.
  scene();await wait(3300)
  assert.deepEqual(log,['away','forgotten','back']);assert.equal(ears().length,4)
})
test('while nobody looks, nothing is decided',async()=>{
  log.length=0;const last=ears().at(-1);for(let i=0;i<3;i++)scene()
  document.hidden=true;everything()
  await wait(4700);assert.deepEqual(log,['away'])
  // Back on the page: the browser says itself that it was a stop.
  document.hidden=false;document.dispatchEvent(new Event('visibilitychange'))
  last.lost=false;say(last,'webglcontextrestored')
  await wait(800);assert.deepEqual(log,['away','forgotten','back']);assert.equal(ears().at(-1),last)
  // Somebody who leaves in the middle and comes back gets the whole time, too.
  const look=hidden=>{document.hidden=hidden;document.dispatchEvent(new Event('visibilitychange'))}
  log.length=0;for(let i=0;i<3;i++)scene()
  everything();await wait(300);look(true);await wait(4500);look(false);await wait(300);assert.deepEqual(log,['away'])
  last.lost=false;say(last,'webglcontextrestored');assert.deepEqual(log,['away','forgotten','back'])
  // And without a word from it, the time starts once somebody looks.
  log.length=0;document.hidden=true;take(last);scene();await wait(800);assert.deepEqual(log,['away'])
  document.hidden=false;document.dispatchEvent(new Event('visibilitychange'))
  await wait(4300);assert.equal(log.at(-1),'back');assert.notEqual(ears().at(-1),last)
})
test('after a stop and recovery the city can still lose its canvas alone',async()=>{
  const city=new Canvas(),said=[]
  graphics(city,{},()=>said.push('taken'))
  everything('and back');await wait(700)
  assert.deepEqual(said,[],'the same city came back')
  log.length=0;take(city);await wait(700)
  assert.deepEqual(said,['taken'],'the city needs a fresh canvas exactly once')
  assert.deepEqual(log,[],'the rest of the film kept its pictures')
})
test('where there is no 3D any more, the old one goes on listening',async()=>{
  log.length=0;const last=ears().at(-1);refusing=true;everything()
  await wait(4300);assert.deepEqual(log,['away'])
  last.lost=false;say(last,'webglcontextrestored')
  assert.deepEqual(log,['away','forgotten','back'])
})
test('where the canvas of the film can say that it is well, a listener that was taken is no stop either',async()=>{
  refusing=false;await wait(700);let down=false
  heed({canvas:new Canvas(),isContextLost:()=>down})
  scene();log.length=0
  take(ears().findLast(c=>!c.lost));await wait(2600)
  assert.deepEqual(log,['away','back'])
  // And the other way round: only the drawings are gone.
  log.length=0;document.hidden=true;down=true;everything();down=false;await wait(2300);assert.ok(!log.includes('forgotten'),'nobody looks')
  document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));await wait(2200);assert.ok(log.includes('forgotten'))
})
