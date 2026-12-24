import test from 'node:test'
import assert from 'node:assert/strict'
import {cut,whole} from '../src/glass/cut.ts'

const settle=()=>new Promise(go=>setTimeout(go,5))
const picture=()=>({closed:0,close(){this.closed++}})
const image={decode:async()=>{},naturalWidth:8,naturalHeight:8,width:8,height:8}
for(const [name,begin] of [['whole',()=>whole(image)],['cut',()=>cut(picture(),0,8,4)]]){
  test(name+' hands its picture over open',async()=>{
    const one=picture();globalThis.createImageBitmap=async()=>one
    const steps=begin();assert.equal(steps.next().value,'wait');await settle()
    const last=steps.next()
    assert.equal(last.done,true);assert.equal(last.value,one);assert.equal(one.closed,0)
  })
  test(name+' closes a picture nobody waits for any more, come or still to come',async()=>{
    const come=picture();globalThis.createImageBitmap=async()=>come
    const first=begin();first.next();await settle();first.return()
    assert.equal(come.closed,1)
    const late=picture();let arrive
    globalThis.createImageBitmap=()=>new Promise(go=>arrive=()=>go(late))
    const second=begin();second.next();await settle();second.return();assert.equal(late.closed,0)
    arrive();await settle();assert.equal(late.closed,1)
  })
}
