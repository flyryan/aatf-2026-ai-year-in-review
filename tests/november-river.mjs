import test from 'node:test'
import assert from 'node:assert/strict'

class Shape{moveTo(){}lineTo(){}bezierCurveTo(){}quadraticCurveTo(){}arc(){}ellipse(){}rect(){}roundRect(){}addPath(){}closePath(){}}
globalThis.Path2D??=Shape
globalThis.DOMMatrix??=class{}
const drawn=new Set()
const paper=(width,height)=>{
  const canvas={width,height}
  const c=new Proxy({canvas,globalAlpha:1},{get:(o,k)=>k in o?o[k]:k==='drawImage'?im=>drawn.add(im):
    k==='getTransform'?()=>({a:1,b:0,c:0,d:1,e:0,f:0}):k==='measureText'?()=>({width:9}):/^create/.test(k)?()=>({addColorStop(){},setTransform(){}}):()=>{}})
  canvas.getContext=()=>c;canvas.addEventListener=()=>{}
  return canvas
}
globalThis.document={createElement:()=>paper(1,1)}
const {at,stageTime}=await import('../src/november/timing.ts')
const {onRiver,unpack}=await import('../src/november/crossing/exchange.ts')
const {approach,through,riverTime,River}=await import('../src/riemann/river.ts')
const {view}=await import('../src/riemann/light.ts')
const {source}=await import('../src/overture/plates.ts')
const open=new Set()
globalThis.createImageBitmap=async im=>{const b={of:im,width:im.width,height:im.height,close(){open.delete(b)}};open.add(b);return b}

const browser=vendor=>Object.defineProperty(globalThis,'navigator',{value:{vendor},configurable:true})
const paintings=()=>new Proxy({},{get:(o,k)=>o[k]??={key:k,src:k,width:2380,height:1339,naturalWidth:2380,naturalHeight:1339,decode:async()=>{}}})

test('in Safari the river never waits for its paintings to be unpacked',async()=>{
  browser('Apple Computer, Inc.')
  const art=paintings()
  const c=paper(1920,1080).getContext('2d'),update=unpack(art),river=new River(),names=['quay','arch','pane']
  const reach=async t=>{update(t);await new Promise(setImmediate)}
  const first=at.riemann-approach
  for(let t=first-4;t<first;t+=1/60)await reach(t)
  assert.deepEqual([...open].map(b=>b.of.key).sort(),[...names].sort())
  // From the bell's reflection, over the join, to the window of the pub.
  for(let t=first+1/60;t<at.riemann+through;t+=.05){
    await reach(t);drawn.clear()
    if(t<at.riemann)onRiver(c,1920,1080,stageTime(t),art)
    else river.draw(c,view(1920,1080),t-at.riemann,art,()=>{},riverTime(t-at.riemann))
    assert.ok(!names.some(n=>drawn.has(art[n])),`${t-at.riemann}`)
    if(t<at.riemann)assert.ok(names.every(n=>drawn.has(source(art[n]))))
  }
  await reach(at.riemann+through)
  assert.equal(open.size,0)
  assert.equal(source(art.quay),art.quay)
})
test('elsewhere the river is drawn from the paintings themselves, which stay smoother',async()=>{
  browser('Google Inc.')
  const art=paintings(),update=unpack(art)
  for(let t=at.riemann-approach-4;t<at.riemann;t+=1/60){update(t);await new Promise(setImmediate)}
  assert.equal(open.size,0)
  assert.equal(source(art.quay),art.quay)
})
