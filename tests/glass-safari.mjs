import test from 'node:test'
import assert from 'node:assert/strict'

// Safari 27.0 on its way to the card: a bitmap made from another bitmap has its colours multiplied
// by their opacity once more. Read back there, 167 at opacity 160 was 105 out of the file and 65
// out of a bitmap of it. This file plays that Safari, tests/glass-send.mjs everybody else.
Object.defineProperty(Navigator.prototype,'vendor',{value:'Apple Computer, Inc.',configurable:true})
const {Glass}=await import('../src/glass/glass.ts')
const w=3600,h=130,rest=()=>new Promise(go=>setImmediate(go))
function card(){
  const sent=[],open=new Set,cuts=[],gl=new Proxy({},{get:(_,k)=>/^[A-Z]/.test(k)?k:(...v)=>{if(k==='texSubImage2D')sent.push({y:v[3],times:v.at(-1).times});return k==='createTexture'?{}:undefined}})
  globalThis.createImageBitmap=async(from,...box)=>{
    const b={bitmap:true,times:from.bitmap?from.times+1:1,close(){open.delete(b)}}
    cuts.push([from,...box]);open.add(b);return b
  }
  return {sent,open,cuts,glass:Object.assign(Object.create(Glass.prototype),{gl})}
}
async function run(steps){for(let s=steps.next();;s=steps.next()){if(s.done)return s.value;await rest()}}
const file=()=>({src:'a.webp',naturalWidth:w,naturalHeight:h,unpacked:0,async decode(){await rest();this.unpacked++}})

test('In Safari the soft edges of a picture reach the card multiplied by their opacity once',async()=>{
  const {sent,open,cuts,glass}=card(),image=file()
  await run(glass.send(image))
  assert.deepEqual(sent,[{y:0,times:1},{y:50,times:1},{y:100,times:1}])
  // Each strip is cut from the file, which was unpacked beforehand, and nothing stays open.
  assert.deepEqual(cuts,[[image,0,0,w,50],[image,0,50,w,50],[image,0,100,w,30]]);assert.equal(image.unpacked,1);assert.equal(open.size,0)
})

test('It cuts nothing before the file is unpacked, and whoever stops leaves nothing open',async()=>{
  const {open,cuts,glass}=card(),image=file(),steps=glass.send(image)
  steps.next();assert.equal(steps.next().value,'wait');assert.equal(cuts.length,0)
  for(let i=0;i<6;i++){await rest();steps.next()}
  assert.ok(cuts.length>0)
  steps.return();await rest();assert.equal(open.size,0)
})

test('A canvas goes from where it is, there too',async()=>{
  const {sent,cuts,glass}=card(),canvas={width:w,height:h,getContext(){assert.fail('nobody asks for its pixels')}}
  await run(glass.send(canvas))
  assert.ok(cuts.every(c=>c[0]===canvas));assert.deepEqual(sent.map(s=>s.times),[1,1,1])
})
