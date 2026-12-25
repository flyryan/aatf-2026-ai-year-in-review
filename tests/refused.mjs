import test,{mock} from 'node:test'
import assert from 'node:assert/strict'

// src/overture/kept.ts, when the browser refuses new graphics after a stop of its graphics
// process: when somebody asks again, and that nothing runs as long as all is well. tests/kept.mjs
// looks at the pictures of every scene in the film.
mock.timers.enable({apis:['setTimeout']})
let gives=true;const ears=[],page=Object.assign(new EventTarget,{hidden:false,listeners:0,createElement:()=>Object.assign(new EventTarget,{getContext(){ears.push(this);return {}}})})
for(const [name,n] of [['addEventListener',1],['removeEventListener',-1]]){const was=page[name];page[name]=function(...a){this.listeners=Math.max(0,this.listeners+n);was.apply(this,a)}}
globalThis.document=page
const {graphics,again,waiting,onceMore,shown,emptied,renewed}=await import('../src/overture/kept.ts')
const canvas={getContext:()=>gives?{}:null},log=[]
let made
// A scene like those of the film: made when a picture needs it, and flat without graphics.
const draw=()=>{if(!made){made=graphics(canvas,{})?'3D':'flat';log.push(made);again(()=>{made=undefined})}}
emptied(()=>{made=undefined});renewed(()=>{log.push('prepare')});shown(draw)
const stop=()=>{for(const kind of ['webglcontextlost','webglcontextrestored'])for(const el of ears)el.dispatchEvent(new Event(kind,{cancelable:true}))}
const said=()=>log.splice(0).join(' ')
const see=hidden=>{page.hidden=hidden;page.dispatchEvent(new Event('visibilitychange'))}

test('a device without graphics is asked once',()=>{
  gives=false;draw();assert.equal(said(),'flat');assert.ok(!waiting()&&!page.listeners)
  mock.timers.tick(60000);onceMore();see(false);assert.equal(said(),'');made=undefined
})
// Before any other stop: from the second one on it is known that there were graphics once.
for(const [when,soon] of [['when they are back',true],['a second later',false]])test('whoever asks between the first loss and the return gets graphics '+when,async()=>{
  const {graphics,again,waiting,guard}=await import('../src/overture/kept.ts?'+when),got=[]
  const ask=()=>{got.push(graphics(canvas,{})?'3D':'flat');again(ask)}
  guard(()=>{},()=>{});const ear=ears.pop(),tell=kind=>ear.dispatchEvent(new Event(kind,{cancelable:true}))
  gives=true;ask();tell('webglcontextlost')
  gives=false;ask();assert.deepEqual(got,['3D','flat']);assert.ok(waiting())
  gives=soon;tell('webglcontextrestored')
  if(!soon){assert.deepEqual(got,['3D','flat','flat']);gives=true;mock.timers.tick(1000)}
  assert.equal(got.at(-1),'3D');assert.ok(!waiting()&&!page.listeners)
})
test('when all is well after a stop, nothing waits and nobody listens',()=>{
  gives=true;stop();assert.equal(said(),'prepare 3D');assert.ok(!waiting()&&!page.listeners)
  mock.timers.tick(60000);onceMore();see(true);see(false);assert.equal(said(),'')
})
test('a first refusal is over after a second',()=>{
  gives=false;stop();assert.equal(said(),'prepare flat');assert.ok(waiting())
  mock.timers.tick(999);assert.equal(said(),'')
  gives=true;mock.timers.tick(1);assert.equal(said(),'prepare 3D')
  assert.ok(!waiting()&&!page.listeners);mock.timers.tick(60000);assert.equal(said(),'')
})
test('three attempts with growing pauses, then one after a jump and one when somebody comes back',()=>{
  gives=false;stop();said()
  for(const pause of [1000,2000,4000]){mock.timers.tick(pause-1);assert.equal(said(),'');mock.timers.tick(1);assert.equal(said(),'prepare flat')}
  assert.ok(!waiting());mock.timers.tick(60000);assert.equal(said(),'')
  onceMore();draw();assert.equal(said(),'prepare flat')
  see(true);assert.equal(said(),'');see(false);assert.equal(said(),'prepare flat')
  gives=true;onceMore();draw();assert.equal(said(),'prepare 3D');assert.ok(!waiting()&&!page.listeners)
})
test('nobody asks while the page is hidden, but as soon as it is seen',()=>{
  gives=false;stop();said();see(true)
  mock.timers.tick(60000);assert.equal(said(),'');gives=true
  see(false);assert.equal(said(),'prepare 3D');assert.ok(!waiting()&&!page.listeners)
})
test('the next stop starts from the beginning',()=>{
  gives=false;stop();for(const pause of [1000,2000,4000])mock.timers.tick(pause)
  said();assert.ok(!waiting())
  stop();said();assert.ok(waiting());gives=true;mock.timers.tick(1000);assert.equal(said(),'prepare 3D')
})
