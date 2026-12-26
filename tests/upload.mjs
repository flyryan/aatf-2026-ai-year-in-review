import test from 'node:test'
import assert from 'node:assert/strict'
import {Texture} from 'three'

// Chrome. A picture on its way to the graphics card is unpacked on another thread first.
Object.defineProperty(globalThis,'navigator',{value:{vendor:'Google Inc.'},configurable:true})
globalThis.document={createElement:()=>({width:300,height:150,getContext(){return {canvas:this}}})}
globalThis.HTMLImageElement=class{constructor(src){this.src=src}}
const asked=[],made=[];let answer
globalThis.fetch=async src=>({ok:true,blob:async()=>src})
globalThis.createImageBitmap=(from,how)=>{asked.push([from,how]);return new Promise((go,fail)=>{answer={go:()=>{const b={closed:0,close(){this.closed++}};made.push(b);go(b)},fail:()=>fail(Error('unreadable'))}})}
const {upload}=await import('../src/overture/shaders.ts')
const tick=async()=>{for(let i=0;i<9;i++)await new Promise(setImmediate)}
const begin=(...names)=>{
  const sent=[],plates=names.map(n=>Object.assign(new Texture(new HTMLImageElement(n)),{flipY:false})),files=plates.map(p=>p.image)
  asked.length=made.length=0
  return {sent,plates,files,steps:upload({initTexture(t){sent.push(t.image)}},plates)}
}

test('The card gets the bitmaps, one a step, and the textures keep their files',async()=>{
  const {sent,plates,files,steps}=begin('sky','rock')
  for(const i of [0,1]){
    assert.equal(steps.next().value,'wait');await tick();assert.equal(steps.next().value,'wait');assert.equal(asked.length,i+1)
    answer.go();await tick();assert.equal(steps.next().value,'work')
    assert.equal(sent[i],made[i]);assert.equal(plates[i].image,files[i]);assert.equal(made[i].closed,1)
  }
  assert.ok(steps.next().done);assert.equal(sent.length,2)
})
test('What WebGL would do to a file is done to its bitmap',async()=>{
  const {plates,steps}=begin('sky','cloud');plates[0].flipY=true;plates[1].premultiplyAlpha=true
  steps.next();await tick();answer.go();await tick();steps.next();steps.next();await tick()
  assert.deepEqual(asked.map(a=>a[1]),[
    {imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'},
    {imageOrientation:'from-image',premultiplyAlpha:'premultiply',colorSpaceConversion:'none'}])
  answer.go()
})
test('One that can’t be unpacked goes from its file, and leaving early keeps nothing',async()=>{
  const {sent,files,steps}=begin('sky')
  // First the file's bytes are tried, then the picture itself.
  steps.next();await tick();answer.fail();await tick();answer.fail();await tick();assert.equal(steps.next().value,'work');assert.deepEqual(sent,files)
  const left=begin('sky','rock');left.steps.next();await tick();left.steps.return();answer.go();await tick()
  assert.deepEqual([left.sent,made[0].closed,left.plates.map(p=>p.image)],[[],1,left.files])
})
test('What isn’t a picture file goes as ever',()=>{
  const {sent,plates,steps}=begin('sky');plates[0].image={width:4,height:4}
  assert.equal(steps.next().value,'work');assert.ok(steps.next().done);assert.deepEqual([sent,asked],[[plates[0].image],[]])
})
