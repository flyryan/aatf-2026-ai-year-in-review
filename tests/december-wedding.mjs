import test from 'node:test'
import assert from 'node:assert/strict'

class Shape{moveTo(){}lineTo(){}bezierCurveTo(){}quadraticCurveTo(){}arc(){}ellipse(){}rect(){}roundRect(){}addPath(){}closePath(){}}
globalThis.Path2D??=Shape
const {at}=await import('../src/december/timing.ts')
const {wedding,merge,unpack}=await import('../src/december/invitation.ts')
const {stage}=await import('../src/december/stage.ts')
const {source}=await import('../src/overture/plates.ts')

const drawn=new Set()
const paper=(width,height)=>{
  const canvas={width,height}
  const c=new Proxy({canvas,globalAlpha:1},{get:(o,k)=>k in o?o[k]:k==='drawImage'?im=>drawn.add(im):
    k==='getTransform'?()=>({a:1,b:0,c:0,d:1,e:0,f:0}):k==='measureText'?()=>({width:9}):/^create/.test(k)?()=>({addColorStop(){},setTransform(){}}):()=>{}})
  canvas.getContext=()=>c
  return canvas
}
globalThis.document={createElement:()=>paper(1,1)}
class Bitmap{closed=false;constructor(of){this.of=of;this.width=of.width;this.height=of.height}close(){this.closed=true}}
let asked=[]
globalThis.createImageBitmap=async im=>{const b=new Bitmap(im);asked.push(b);return b}

test('the wedding never waits for its night sky or its chip to be unpacked',async()=>{
  const art=new Proxy({},{get:(o,k)=>o[k]??={key:k,src:k,width:2200,height:1238,naturalWidth:2200,naturalHeight:1238,decode:async()=>{}}})
  const c=paper(1920,1080).getContext('2d'),update=unpack(art)
  const reach=async t=>{update(t);await new Promise(setImmediate)}
  for(let t=at.wedding-4;t<at.wedding-merge-.5;t+=1/60)await reach(t)
  assert.deepEqual(asked.map(b=>b.of.key).sort(),['chip','sidereal'])
  // From the first faint frame to the last fold of the letter.
  for(let t=at.wedding-merge;t<at.opus;t+=.1){
    await reach(t);drawn.clear()
    wedding(stage(c,1920,1080,t-at.wedding,art))
    assert.ok(!drawn.has(art.sidereal)&&!drawn.has(art.chip),`${t-at.wedding}`)
    if(t<at.wedding)assert.ok(drawn.has(source(art.sidereal))&&drawn.has(source(art.chip)))
  }
  assert.ok(asked.every(b=>!b.closed))
  await reach(at.opus)
  assert.ok(asked.length===2&&asked.every(b=>b.closed))
  assert.equal(source(art.sidereal),art.sidereal)
})
