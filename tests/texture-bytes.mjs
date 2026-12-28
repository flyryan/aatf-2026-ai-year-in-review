// Site 29:38: the paper town's scans went to the graphics card as bitmaps, 11 to 26 ms each in Safari.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {RedFormat,Texture} from 'three'

const w=2048,h=1100,at=(x,y)=>[(x*7+y*3)%251,(x+y)%256,y%256,255]
class Canvas{
  width=w;height=h;from=0
  getContext(){return {drawImage:(_,x,y)=>{this.from=y},getImageData:(x,y,wide,n)=>{
    const data=new Uint8ClampedArray(wide*n*4)
    for(let r=0;r<n;r++)for(let i=0;i<wide;i++)data.set(at(i,this.from+y+r),(r*wide+i)*4)
    return {data}}}}
}
class Picture{naturalWidth=w;naturalHeight=h;width=w;height=h;async decode(){}}
const wait=()=>new Promise(go=>setTimeout(go,0))
function card(){
  const kept=new Map,log=[],bytes=[],g={RED:1,RGBA:4,texSubImage2D:(...a)=>{log.push([a[3],a[5]]);bytes.push([a[3],a[5],a[6],a[8]])},generateMipmap:()=>log.push('levels'),pixelStorei(){}}
  const of=o=>{if(!kept.has(o))kept.set(o,{});return kept.get(o)}
  const initTexture=t=>{const mine=of(t),s=of(t.source);mine.__webglTexture??={};if(mine.__version===t.version)return;if(s.__version!==t.source.version){if(t.source.dataReady)log.push('whole');s.__version=t.source.version}mine.__version=t.version}
  return {log,bytes,kept,initTexture,properties:{get:of},state:{bindTexture(){}},getContext:()=>g}
}
const world=async f=>{
  const was=[globalThis.HTMLImageElement,globalThis.document]
  globalThis.HTMLImageElement=Picture;globalThis.document={createElement:()=>new Canvas}
  try{await f((await import('../src/overture/bytes.ts')).inBytes)}finally{[globalThis.HTMLImageElement,globalThis.document]=was}
}
const texture=(image,red,flip)=>{const t=new Texture(image);t.flipY=flip;if(red)t.format=RedFormat;t.needsUpdate=true;return t}

test('every point arrives once in its place, a strip a step, and then the texture counts as sent',()=>world(async inBytes=>{
  for(const image of [new Picture,new Canvas])for(const red of [true,false])for(const flip of [true,false]){
    const r=card(),t=texture(image,red,flip);let before=0
    for(const _ of inBytes(r,t)){assert.ok(r.log.filter(l=>l!=='levels').length-before<=1);before=r.log.length;await wait()}
    assert.equal(r.log.at(-1),'levels')
    const seen=new Uint8Array(h)
    for(const [y,n,format,data] of r.bytes){
      const size=red?1:4;assert.equal(format,size);assert.equal(data.length,w*n*size)
      for(let k=0;k<n;k++){seen[y+k]++
        for(const x of [0,1,777,w-1])for(let q=0;q<size;q++)assert.equal(data[(k*w+x)*size+q],at(x,flip?h-1-y-k:y+k)[q])}
    }
    assert.ok(seen.every(n=>n===1));const sent=r.log.length;r.initTexture(t);assert.equal(r.log.length,sent)
  }
}))
test('at a see-through point it stops, and the texture is still to be sent',()=>world(async inBytes=>{
  const was=Canvas.prototype.getContext
  Canvas.prototype.getContext=function(){const c=was.call(this),get=c.getImageData;c.getImageData=(...a)=>{const d=get(...a);d.data[d.data.length-1]=254;return d};return c}
  try{
    const r=card(),t=texture(new Picture,false,false),steps=inBytes(r,t);let step;while(!(step=steps.next()).done)await wait()
    assert.equal(step.value,false);assert.deepEqual(r.log,[]);r.initTexture(t);assert.deepEqual(r.log,['whole'])
  }finally{Canvas.prototype.getContext=was}
}))
test('whoever draws it earlier gets all of it from the picture, wherever the strips stand',()=>world(async inBytes=>{
  for(let after=1;after<7;after++)for(const leave of [true,false]){
    const r=card(),t=texture(new Picture,true,true),steps=inBytes(r,t)
    for(let n=0;n<after&&!steps.next().done;n++)await wait()
    const done=r.log.includes('levels');r.initTexture(t);assert.equal(r.log.includes('whole'),!done,'after '+after)
    if(leave)steps.return();else for(const _ of steps)await wait()
    r.log.length=0;r.initTexture(t);assert.deepEqual(r.log,[])
  }
}))
test('the town sends its opaque scans and the poem that way in Safari',()=>{
  const s=readFileSync('src/opus/stage.ts','utf8')
  assert.match(s,/if\(safari&&!t\.premultiplyAlpha\)\{yield\* inBytes\(r,t\);continue\}/)
  assert.match(s,/if\(safari\)yield\* inBytes\(r,this\.verse\)/)
})
