import test from 'node:test'
import assert from 'node:assert/strict'

// The station `snow` unpacks large pictures of the film, one ahead. Whoever jumps on in the middle
// must not leave them open: the room alone takes 21 MB.
const nothing=()=>new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true})
Object.assign(globalThis,{innerWidth:1280,innerHeight:720,Path2D:class{moveTo(){} lineTo(){} closePath(){} quadraticCurveTo(){} bezierCurveTo(){} ellipse(){} arc(){} rect(){} addPath(){}},
  document:{createElement:()=>({getContext:nothing}),querySelector:()=>null,getElementById:()=>null,querySelectorAll:()=>[],fonts:{load:async()=>[]}}})
const {make}=await import('../src/ending/snow/index.ts')
const settle=()=>new Promise(go=>setTimeout(go,3))
// Unpacks in the order it is asked, one each time `arrive` is called.
function begin(lost){
  const coming=[],open=new Set(),all=[]
  globalThis.createImageBitmap=image=>new Promise((go,no)=>coming.push(()=>{
    if(image.path===lost)return no(Error('refused'))
    const b={path:image.path,close(){assert.ok(open.delete(b),b.path+' is closed twice')}};open.add(b);all.push(b.path);go(b)}))
  const station=make({picture:async path=>({path}),renderer:{},texture(){},send:function*(){for(;;)yield 'wait'}}),steps=station.prepare()
  return {station,steps,open,all,arrive:async()=>{await settle();coming.shift()?.();await settle()},rest:async()=>{while(coming.length)coming.shift()();await settle()}}
}
test('snow closes every picture that it unpacked when somebody jumps on, come or still to come',async()=>{
  for(let come=0;come<=5;come++)for(const taken of [false,true]){
    const s=begin();s.steps.next()
    for(let i=0;i<come;i++){await s.arrive();if(taken||i<come-1)s.steps.next()}
    if(come)assert.ok(s.open.size)
    s.steps.return();s.station.dispose();await s.rest()
    assert.deepEqual([...s.open].map(b=>b.path),[],'stopped after '+come+' of 5')
  }
})
test('snow closes the picture after one that can’t be unpacked',async()=>{
  const s=begin('may/typing-room.webp');s.steps.next();await s.arrive();await s.arrive();assert.ok(s.open.size)
  assert.throws(()=>s.steps.next(),/refused/);s.station.dispose();await s.rest();assert.equal(s.open.size,0)
})
