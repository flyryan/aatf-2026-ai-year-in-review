// Site 23:46 and 27:08: nine pictures of the city and five of Astra's went to the graphics card whole, 13 to 39 ms each in Safari.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Texture} from 'three'

class Picture{naturalWidth=1000;naturalHeight=500;width=1000;height=500;async decode(){}}
const wait=()=>new Promise(go=>setTimeout(go,0))
// What three.js keeps of a texture, and what it does when one is drawn.
function card(){
  const kept=new Map,log=[],g={texSubImage2D:(...a)=>log.push([a[3],a[5]]),generateMipmap:()=>log.push('levels'),pixelStorei(){}}
  const of=o=>{if(!kept.has(o))kept.set(o,{});return kept.get(o)}
  const initTexture=t=>{const mine=of(t),s=of(t.source);mine.__webglTexture??={};if(mine.__version===t.version)return;if(s.__version!==t.source.version){if(t.source.dataReady)log.push('whole');s.__version=t.source.version}mine.__version=t.version}
  return {log,kept,initTexture,properties:{get:of},state:{bindTexture(){}},getContext:()=>g}
}
// See-through unless told otherwise: an opaque picture goes as plain bytes (texture-bytes.mjs).
let solid=false
const pad=()=>({getContext:()=>({drawImage(){},getImageData:(x,y,w,n)=>({data:new Uint8ClampedArray(w*n*4).fill(solid?255:9)})})})
const world=async f=>{
  const open=new Set,was=[globalThis.HTMLImageElement,globalThis.createImageBitmap,globalThis.document]
  globalThis.document={createElement:pad}
  globalThis.HTMLImageElement=Picture;globalThis.createImageBitmap=async()=>{const b={close(){open.delete(b)}};open.add(b);return b}
  try{const {inStrips}=await import('../src/overture/strips.ts');await f(inStrips,open);await wait();assert.equal(open.size,0,'a bitmap stays open')}
  finally{[globalThis.HTMLImageElement,globalThis.createImageBitmap,globalThis.document]=was}
}
const texture=()=>{const t=new Texture(new Picture);t.flipY=false;t.needsUpdate=true;return t}

test('every row arrives once, a strip a step, and then the texture counts as sent',()=>world(async inStrips=>{
  for(const premultiplied of [false,true]){
    const r=card(),t=texture();t.premultiplyAlpha=premultiplied;let before=0
    for(const _ of inStrips(r,[t],Infinity,true)){assert.ok(r.log.length-before<=2);before=r.log.length;await wait()}
    assert.equal(r.log.pop(),'levels');assert.deepEqual(r.log,[[0,200],[200,200],[400,100]])
    r.initTexture(t);assert.equal(r.log.length,3)
  }
}))
test('whoever draws it earlier gets all of it from the file, wherever the strips stand',()=>world(async inStrips=>{
  for(let after=1;after<9;after++)for(const leave of [true,false]){
    const r=card(),t=texture(),steps=inStrips(r,[t],Infinity,true)
    for(let n=0;n<after&&!steps.next().done;n++)await wait()
    const done=r.log.includes('levels');r.initTexture(t);assert.equal(r.log.includes('whole'),!done,'after '+after)
    if(leave)steps.return();else for(const _ of steps)await wait()
    r.log.length=0;r.initTexture(t);assert.deepEqual(r.log,[])
  }
}))
test('a card that was lost in between is not taken for one that has the picture',()=>world(async inStrips=>{
  const r=card(),t=texture();let n=0
  for(const _ of inStrips(r,[t],Infinity,true)){if(++n===6)r.kept.clear();await wait()}
  r.log.length=0;r.initTexture(t);assert.deepEqual(r.log,['whole'])
}))
test('with less than ten seconds left after a jump the picture goes whole',()=>world(async inStrips=>{
  for(const [left,whole] of [[9,true],[11,false]]){
    const r=card(),t=texture();for(const _ of inStrips(r,[t],left,true))await wait()
    assert.equal(r.log.includes('whole'),whole)
  }
}))
test('an opaque picture goes as bytes and needs no bitmap',()=>world(async(inStrips,open)=>{
  solid=true
  try{
    const r=card(),t=texture(),make=globalThis.createImageBitmap;globalThis.createImageBitmap=()=>{throw Error('a bitmap')}
    try{for(const _ of inStrips(r,[t],Infinity,true))await wait()}finally{globalThis.createImageBitmap=make}
    assert.deepEqual(r.log,[[0,500],'levels']);r.initTexture(t);assert.equal(r.log.length,2)
  }finally{solid=false}
}))
test('the city in the air and Astra send their pictures so, and the first closes what a jump leaves open',()=>{
  const s=readFileSync('src/riemann/city.ts','utf8')
  assert.match(readFileSync('src/december/feature.ts','utf8'),/yield\* inStrips\(r,\[\.\.\.painted\(city\.scene\),\.\.\.reel\.prints\],late-this\.last\)/)
  assert.match(readFileSync('src/november/feature.ts','utf8'),/prepareCity\(crossing-elapsed\)/)
  assert.match(s,/yield\* inStrips\(this\.renderer,this\.textures,left\)/);assert.match(s,/step\.value==='wait'\)\{this\.construction\.return\(/)
})
