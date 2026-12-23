import assert from 'node:assert/strict'
import test from 'node:test'

const sheets=[]
const context=canvas=>({canvas,imageSmoothingQuality:'low',calls:[],matrix:{a:1,b:0,c:0,d:1},
  getTransform(){return this.matrix},drawImage(...a){this.calls.push([this.imageSmoothingQuality,...a])}})
globalThis.document={createElement(){const el={};el.getContext=()=>el.context??=context(el);sheets.push(el);return el}}
const load=async vendor=>{
  Object.defineProperty(globalThis,'navigator',{value:{vendor},configurable:true})
  return (await import('../src/overture/paint.ts?'+vendor)).scaled
}
const plaster=()=>({width:1024,height:1024})

test('Safari scales a picture drawn many times a frame once, not once a call',async()=>{
  const scaled=await load('Apple Computer, Inc.'),im=plaster(),c=context({})
  c.imageSmoothingQuality='medium'
  c.matrix={a:0,b:.5,c:-.5,d:0}
  for(let i=0;i<48;i++)scaled(c,im,i*20,0,20,1024,i*10,0,20,1024)
  assert.equal(sheets.length,1)
  assert.deepEqual([sheets[0].width,sheets[0].height],[512,512])
  assert.deepEqual(c.calls[3],['low',sheets[0],30,0,10,512,30,0,20,1024])
  assert.ok(c.calls.every(([quality,picture])=>quality==='low'&&picture===sheets[0]))
  assert.equal(c.imageSmoothingQuality,'medium')
  c.matrix={a:2,b:0,c:0,d:2};scaled(c,im,0,0,1024,1024,0,0,1024,1024)
  assert.equal(c.calls.at(-1)[1],im)
  c.matrix={a:1e-6,b:0,c:0,d:0};scaled(c,im,0,0,1024,1024,0,0,1024,1024)
  assert.deepEqual([c.calls.at(-1)[1].width,sheets.length],[4,8])
})

test('Every other browser and every plain drawing keeps the picture itself',async()=>{
  sheets.length=0
  for(const [vendor,quality] of [['Google Inc.','medium'],['','medium'],['Apple Computer, Inc.','low'],['Apple Computer, Inc.','high']]){
    const scaled=await load(vendor),im=plaster(),c=context({})
    c.imageSmoothingQuality=quality;c.matrix={a:.1,b:0,c:0,d:.1}
    scaled(c,im,3,0,20,1024,7,8,20,1024)
    assert.deepEqual(c.calls,[[quality,im,3,0,20,1024,7,8,20,1024]])
  }
  assert.equal(sheets.length,0)
})
