import test from 'node:test'
import assert from 'node:assert/strict'

Object.defineProperty(globalThis,'navigator',{value:{vendor:'Apple Computer, Inc.'},configurable:true})
const {current}=await import('../src/september/entrance.ts')

// Where light is added, a gradient costs Safari twenty times as much as a
// picture, and nearly two hundred motes drift past the bubbles in a frame.
test('in Safari the glow round each mote is a picture, painted once for each colour',t=>{
  const previous={document:globalThis.document,Path2D:globalThis.Path2D}
  t.after(()=>{for(const [k,v] of Object.entries(previous))if(v===undefined)delete globalThis[k];else globalThis[k]=v})
  globalThis.Path2D=class{ellipse(){}}
  let sheets=0
  const pen=seen=>{
    const kept=[]
    return new Proxy({globalAlpha:1,globalCompositeOperation:'source-over',canvas:{}},{get:(o,k)=>{
      if(k==='save')return ()=>kept.push({...o})
      if(k==='restore')return ()=>Object.assign(o,kept.pop())
      if(k in o)return o[k]
      return (...a)=>{seen?.(k,o);return k.startsWith('create')?{addColorStop(){}}:undefined}
    }})
  }
  globalThis.document={createElement:()=>{sheets++;return {getContext:()=>pen()}}}
  let pictures=0,shaded=0
  const c=pen((k,o)=>{
    if(k==='drawImage')pictures++
    if(k==='fillRect'&&o.globalCompositeOperation==='lighter')shaded++
  })
  for(let at=3;at<9;at+=.5)current(c,1920,1080,at,{})
  assert.equal(shaded,0)
  assert.ok(pictures>12*100)
  assert.equal(sheets,2)
})
