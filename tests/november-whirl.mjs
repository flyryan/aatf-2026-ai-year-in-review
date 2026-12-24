import test from 'node:test'
import assert from 'node:assert/strict'
import {whirl} from '../src/november/finale/whirl.ts'

// Seven thousand lamps and as many trails. By turns they take Safari a
// quarter longer, and light adds up to the same picture in any order.
test('every lamp of the whirl is lit before the first trail is drawn',t=>{
  const previous={document:globalThis.document,Path2D:globalThis.Path2D}
  t.after(()=>{for(const [k,v] of Object.entries(previous))if(v===undefined)delete globalThis[k];else globalThis[k]=v})
  globalThis.Path2D=class{}
  const pen=seen=>new Proxy({globalAlpha:1,globalCompositeOperation:'source-over',canvas:{}},{get:(o,k)=>k in o?o[k]:(...a)=>{seen?.(k,o);return k.startsWith('create')?{addColorStop(){}}:undefined}})
  globalThis.document={createElement:()=>({getContext:()=>pen()})}
  for(const time of [273,275.5,277]){
    const calls=[]
    whirl(pen((k,o)=>{if(k==='drawImage'||k==='stroke'){calls.push(k);assert.equal(o.globalCompositeOperation,'lighter')}}),1920,1080,time)
    const first=calls.indexOf('stroke')
    assert.ok(first>5000,'the first trail comes after '+first+' lamps')
    assert.ok(calls.length-first>5000)
    assert.ok(!calls.slice(first).includes('drawImage'))
  }
})
