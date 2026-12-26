// The nine pages of the lamp's station are worked out while the station before it plays: src/ending/lamp/fields.ts.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

// Sheets that give a pattern when they are asked for their pixels.
const pen=canvas=>new Proxy({canvas},{set:()=>true,get:(o,k)=>k in o?o[k]:k==='measureText'?()=>({width:400}):k==='getImageData'?(x,y,w,h)=>{
  const data=new Uint8ClampedArray(w*h*4);for(let i=0,s=7;i<data.length;i++){s=Math.imul(s,1103515245)+12345|0;data[i]=s>>>16}
  return {width:w,height:h,data}}:()=>{}})
globalThis.document={createElement(){const c={width:0,height:0};return Object.assign(c,{getContext:()=>pen(c)})},addEventListener(){},querySelector:()=>null}
globalThis.ImageData=class{constructor(width,height){Object.assign(this,{width,height,data:new Uint8ClampedArray(width*height*4)})}}
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error'})
test.after(()=>server.close())
const {fields}=await server.ssrLoadModule('/src/ending/lamp/fields.ts')

test('The lamp’s pages rest in the middle of their long sums, and come out the same',()=>{
  const {now}=performance,{max}=Math
  // Nearly every sum takes the larger of two numbers for each point: so much was worked out at once.
  const run=clock=>{
    let sums=0,most=0
    performance.now=clock;Math.max=(...all)=>{sums++;return max(...all)}
    try{const work=fields(false);for(;;){const step=work.next();most=max(most,sums);sums=0;if(step.done)return {most,made:step.value}}}
    finally{performance.now=now;Math.max=max}
  }
  // A clock that stands, and one on which every few rows take too long.
  let ms=1e6
  const still=run(()=>ms),slow=run(()=>ms+=5),{width,height}=still.made[0]
  assert.equal(still.made.length,9);assert.equal(slow.made.length,9)
  still.made.forEach((page,i)=>{assert.ok(page.data.some(v=>v!==page.data[0]));assert.ok(Buffer.from(page.data).equals(Buffer.from(slow.made[i].data)))})
  assert.ok(still.most>=width*height);assert.ok(slow.most<width*height/4,slow.most+' of '+width*height+' points at once')
})
