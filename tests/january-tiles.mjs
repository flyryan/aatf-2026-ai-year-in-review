import test from 'node:test'
import assert from 'node:assert/strict'

// Chrome, on the hosted page.
Object.defineProperty(globalThis,'navigator',{value:{vendor:'Google Inc.'},configurable:true})
const open=new Set(),asked=[]
globalThis.Path2D=class{constructor(){return new Proxy(this,{get:()=>()=>{}})}}
globalThis.DOMMatrix=class{scale(){return this}}
globalThis.document={createElement(){
  const canvas={width:0,height:0},c=new Proxy({canvas},{get:(o,name)=>name in o?o[name]:(...v)=>{
    if(name==='createPattern'){assert.ok(open.has(v[0]));asked.push(v[0])}
    if(name==='getImageData'||name==='createImageData')return {data:new Uint8ClampedArray((v.length>2?v[2]*v[3]:v[0]*v[1])*4)}
    return {addColorStop(){},setTransform(){}}
  },set:()=>true})
  canvas.getContext=()=>c;return canvas
}}
globalThis.fetch=async()=>({ok:true,blob:async()=>({})})
globalThis.createImageBitmap=async(_,{resizeWidth:width,resizeHeight:height})=>{const tile={width,height,close(){open.delete(this)}};open.add(tile);return tile}
const {Coast}=await import('../src/january/coast.ts')
const art=()=>Object.fromEntries(['meadow','trail','coast','plaster'].map(name=>[name,{src:name,complete:true,width:1024,height:1024,naturalWidth:1024,naturalHeight:1024,addEventListener(){}}]))

test('The two halved tiles of January’s ground are closed when it is painted',async()=>{
  let most=0
  await new Coast(art()).prepaint(320,180,async()=>{most=Math.max(most,open.size)})
  assert.equal(most,2);assert.equal(asked.length,2);assert.equal(open.size,0)
})

test('They are closed too when a graphics stop breaks the preparation off',async()=>{
  let n=0
  await assert.rejects(new Coast(art()).prepaint(320,180,async()=>{if(++n===2){assert.equal(open.size,2);throw Error('stopped')}}),/stopped/)
  assert.equal(open.size,0)
})
