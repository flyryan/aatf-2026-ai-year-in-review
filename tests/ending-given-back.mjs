import test from 'node:test'
import assert from 'node:assert/strict'

// The station `snow` unpacks large pictures of the film, one ahead. Whoever jumps on in the middle
// must not leave them open: the room alone takes 21 MB.
const nothing=()=>new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true})
Object.assign(globalThis,{innerWidth:1280,innerHeight:720,Path2D:class{moveTo(){} lineTo(){} closePath(){} quadraticCurveTo(){} bezierCurveTo(){} ellipse(){} arc(){} rect(){} addPath(){}},
  document:{createElement:()=>({getContext:nothing}),querySelector:()=>null,getElementById:()=>null,querySelectorAll:()=>[],fonts:{load:async()=>[]}}})
const {make}=await import('../src/ending/snow/index.ts')
const settle=()=>new Promise(go=>setTimeout(go,3))
// Unpacks in the order it is asked, one each time `arrive` is called. `on` goes on until it has to wait.
function begin(lost,decode=async()=>{}){
  const coming=[],open=new Set(),all=[]
  let most=0
  globalThis.createImageBitmap=image=>new Promise((go,no)=>{most=Math.max(most,coming.push(()=>{
    if(image.path===lost)return no(Error('refused'))
    const b={path:image.path,close(){assert.ok(open.delete(b),b.path+' is closed twice')}};open.add(b);all.push(b.path);go(b)}))})
  const station=make({picture:async path=>({path,decode:()=>decode(path)}),renderer:{},texture(){},send:function*(){for(;;)yield 'wait'}}),steps=station.prepare()
  return {station,steps,open,all,coming,most:()=>most,on:async()=>{for(let i=0;i<4;i++){await settle();steps.next()}},arrive:async()=>{await settle();coming.shift()?.();await settle()},rest:async()=>{while(coming.length)coming.shift()();await settle()}}
}
test('snow closes every picture that it unpacked when somebody jumps on, come or still to come',async()=>{
  for(let come=0;come<=5;come++)for(const taken of [false,true]){
    const s=begin(),name='stopped after '+come+' of 5';await s.on()
    for(let i=0;i<come;i++){await s.arrive();if(taken||i<come-1)await s.on()}
    assert.equal(s.open.size,come,name);assert.equal(s.coming.length,come===5||come&&!taken?0:1,name)
    s.steps.return();s.station.dispose();await s.rest()
    assert.deepEqual([...s.open].map(b=>b.path),[],name)
  }
})
// Safari unpacks at once, whatever the promise says: two in one step stopped the picture for 89 milliseconds.
test('snow unpacks its pictures one at a time, in their order',async()=>{
  const s=begin();await s.on();for(let i=0;i<5;i++){await s.arrive();await s.on()}
  assert.equal(s.most(),1);assert.deepEqual(s.all,['may/typing-room','may/empty-keys','january/coast','january/plaster','january/meadow'].map(n=>n+'.webp'))
  s.steps.return();s.station.dispose();assert.equal(s.open.size,0)
})
test('snow closes the pictures before one that can’t be unpacked',async()=>{
  const s=begin('january/coast.webp');await s.on();for(let i=0;i<2;i++){await s.arrive();await s.on()}
  assert.equal(s.open.size,2);await s.arrive()
  assert.throws(()=>s.steps.next(),/refused/);s.station.dispose();await s.rest();assert.equal(s.open.size,0)
})
// What was unpacked when the film loaded may be gone by now. createImageBitmap() would do it again
// in the middle of a frame, decode() does it beside the page.
test('snow lets each picture be decoded before it unpacks it, and unpacks it also when that fails',async()=>{
  let done;const s=begin(undefined,path=>path==='may/typing-room.webp'?new Promise(go=>{done=go}):Promise.reject(Error('no')))
  await s.on();assert.equal(s.coming.length,0)
  done();await settle();assert.equal(s.coming.length,1)
  for(let i=0;i<5;i++){await s.arrive();await s.on()}
  assert.equal(s.all.length,5);s.steps.return();s.station.dispose();assert.equal(s.open.size,0)
})
