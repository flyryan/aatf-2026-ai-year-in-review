import test from 'node:test'
import assert from 'node:assert/strict'

// The paw that catches the ball is worked out dot by dot, and only where it is or was a picture ago.
// So what a picture shows must not depend on the ones before it.
globalThis.ImageData??=class{constructor(w,h){this.data=new Uint8ClampedArray(4*w*h)}}
globalThis.document={createElement:()=>{
  const c={width:0,height:0};c.getContext=()=>c.pen??={canvas:c,createImageData:(w,h)=>new ImageData(w,h),putImageData(p,_,__,x,y,w,h){
    c.dots??=new Uint32Array(c.width*c.height);const from=new Uint32Array(p.data.buffer)
    for(let j=y;j<y+h;j++)c.dots.set(from.subarray(j*c.width+x,j*c.width+x+w),j*c.width+x)
  }}
  return c
}}
const {glove:played}=await import('../src/april/glove.ts'),{catchPose,enter,exit}=await import('../src/april/grip.ts')
// The part of the canvas that goes onto the film, each empty dot as nothing.
function picture(glove,w,h,t){
  let out;glove({drawImage(from,x,y,W,H,...to){out=[to,Array.from({length:H},(_,j)=>from.dots?.slice((y+j)*from.width+x,(y+j)*from.width+x+W).map(v=>v>>>24?v:0)??new Uint32Array(W))]}},w,h,catchPose(w,h,t),t)
  return out
}
test('the paw looks the same after any other picture as when it is the first',async()=>{
  let n=0,most=0
  for(const [w,h] of [[1000,700],[500,1000]])for(const t of [enter+.02,3.8,4,4.15,4.5,5,5.4,5.52,4.2,3.75,5.45,exit-.02,4.6]){
    const {glove:first}=await import('../src/april/glove.ts?'+n++),a=picture(played,w,h,t),b=picture(first,w,h,t)
    assert.deepEqual(a?.[0],b?.[0]);if(!a)continue
    a[1].forEach((row,j)=>assert.ok(!Buffer.compare(Buffer.from(row.buffer),Buffer.from(b[1][j].buffer)),'row '+j+' at '+t))
    most=Math.max(most,a[1].flatMap(row=>[...row].filter(Boolean)).length)
  }
  assert.ok(most>2e4)
})
