import test from 'node:test'
import assert from 'node:assert/strict'

// Whether Chrome draws with a graphics card, near.ts learns from one picture. A wrong answer would hold for the whole visit.
// Here every picture says that there is none, and the ones with odd sides are the first to arrive.
const asked=[],drawn=[]
globalThis.HTMLImageElement=class{constructor(src,w,h){Object.assign(this,{src,complete:true,naturalWidth:w,naturalHeight:h})}}
globalThis.CanvasRenderingContext2D=class{constructor(canvas){this.canvas=canvas;this.filter='none';this.imageSmoothingQuality='low'}getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}}getContextAttributes(){return {}}getImageData(){const {image}=drawn.pop();if(image.src)asked.push(image.src);return {data:[image.src||this.imageSmoothingQuality!=='low'?9:0]}}}
CanvasRenderingContext2D.prototype.drawImage=function(image,...at){drawn.push({on:this.canvas,image,at})}
Object.defineProperty(globalThis,'navigator',{value:{vendor:'Google Inc.'},configurable:true})
globalThis.document={querySelector:()=>null,createElement(){const el={width:300,height:150,addEventListener(){},getContext:()=>el.c??=new CanvasRenderingContext2D(el)};return el}}
globalThis.fetch=async()=>({ok:true,blob:async()=>new Blob(['x'])})
const sizes=[[910,1365],[830,1245],[800,1200],[640,640]],art=sizes.map(([w,h])=>new HTMLImageElement(w+'x'+h,w,h));let next=0
globalThis.createImageBitmap=async()=>{const [width,height]=sizes[next++];return {width,height,close(){}}}
const {lay}=await import('../src/overture/near.ts')

test('Without an icon the page asks its first picture whose sides divide by eight, and only that one',async()=>{
  for(const image of art)await lay([image],true)
  assert.deepEqual(asked,['800x1200'])
})
