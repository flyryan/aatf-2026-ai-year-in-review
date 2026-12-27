import test from 'node:test'
import assert from 'node:assert/strict'
import {Glass} from '../src/glass/glass.ts'

// What reaches the card, and what is unpacked, cut and closed on the way.
const w=3600,h=130,rest=()=>new Promise(go=>setImmediate(go))
function table(){
  const log=[],gl=new Proxy({},{get:(_,k)=>/^[A-Z]/.test(k)?k:(...v)=>{log.push([k,...v.map(x=>x?.name??(ArrayBuffer.isView(x)?`bytes ${x.byteOffset} to ${x.byteOffset+x.byteLength}`:x))].join(' '));return k==='createTexture'?{name:'texture'}:undefined}})
  let cuts=0
  const bitmap=name=>({name,width:w,height:h,close(){log.push('close '+name)}})
  globalThis.createImageBitmap=async(from,...box)=>{log.push(`cut ${from.name} ${box.filter(x=>typeof x==='number').join(' ')}`.trim());return bitmap(box.length>2?'strip '+ ++cuts:'unpacked '+from.name)}
  return {log,glass:Object.assign(Object.create(Glass.prototype),{gl})}
}
async function run(steps){for(let s=steps.next();;s=steps.next()){if(s.done)return s.value;await rest()}}
const uploads=log=>log.filter(l=>l.startsWith('texSubImage2D')).map(l=>l.replace('texSubImage2D TEXTURE_2D 0 0 ',''))
const settings=log=>[...new Set(log.filter(l=>l.startsWith('pixelStorei')))]
const plain=['pixelStorei UNPACK_FLIP_Y_WEBGL false','pixelStorei UNPACK_PREMULTIPLY_ALPHA_WEBGL false','pixelStorei UNPACK_COLORSPACE_CONVERSION_WEBGL NONE']
const strips=['0 RGBA UNSIGNED_BYTE strip 1','50 RGBA UNSIGNED_BYTE strip 2','100 RGBA UNSIGNED_BYTE strip 3']

test('A picture file is unpacked once and goes to the card in strips, as ever',async()=>{
  const {log,glass}=table()
  await run(glass.send({name:'file',src:'a.webp',naturalWidth:w,naturalHeight:h,width:1,height:1,decode:async()=>{}}))
  const cuts=log.filter(l=>l.startsWith('cut '))
  assert.equal(cuts.length,4);assert.ok(cuts[0].startsWith('cut file'));assert.deepEqual(cuts.slice(1),['cut unpacked file 0 0 3600 50','cut unpacked file 0 50 3600 50','cut unpacked file 0 100 3600 30'])
  assert.deepEqual(uploads(log),strips);assert.deepEqual(settings(log),plain)
  assert.ok(log.includes(`texStorage2D TEXTURE_2D 12 RGBA8 ${w} ${h}`))
  for(const name of ['strip 1','strip 2','strip 3','unpacked file'])assert.equal(log.filter(l=>l==='close '+name).length,1,name)
})

test('Pixels go to the card as they are, nothing is cut',async()=>{
  const {log,glass}=table(),row=w*4
  await run(glass.send({data:new Uint8ClampedArray(row*h),width:w,height:h}))
  assert.deepEqual(uploads(log),[[0,50],[50,50],[100,30]].map(([y,n])=>`${y} ${w} ${n} RGBA UNSIGNED_BYTE bytes ${y*row} to ${(y+n)*row}`))
  assert.ok(!log.some(l=>/^cut|^close/.test(l)));assert.deepEqual(settings(log),plain)
})

test('A canvas is cut where it is: it is neither read back nor unpacked, and stays its owner’s',async()=>{
  const {log,glass}=table(),canvas={name:'canvas',width:w,height:h,getContext(){assert.fail('nobody asks for its pixels')}}
  await run(glass.send(canvas))
  assert.deepEqual(log.filter(l=>l.startsWith('cut ')),['cut canvas 0 0 3600 50','cut canvas 0 50 3600 50','cut canvas 0 100 3600 30'])
  assert.deepEqual(uploads(log),strips);assert.deepEqual(settings(log),plain)
  for(const name of ['strip 1','strip 2','strip 3'])assert.equal(log.filter(l=>l==='close '+name).length,1,name)
  // Whoever stops in the middle leaves nothing behind.
  const half=table(),steps=half.glass.send(canvas);for(let i=0;i<8;i++){steps.next();await rest()}
  steps.return();await rest()
  const cut=half.log.filter(l=>l.startsWith('cut ')).length
  assert.ok(cut>0);assert.equal(half.log.filter(l=>l.startsWith('close strip')).length,cut);assert.ok(half.log.includes('deleteTexture texture'))
})
