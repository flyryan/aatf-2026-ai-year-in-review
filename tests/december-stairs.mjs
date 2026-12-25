import test from 'node:test'
import assert from 'node:assert/strict'

// Every canvas that is made, with the pictures drawn into it.
const made=[]
const context=canvas=>new Proxy({canvas,drawn:[]},{get:(o,k)=>k in o?o[k]:k==='drawImage'?(...v)=>o.drawn.push(v):k.startsWith?.('create')?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{o[k]=v;return true}})
globalThis.Path2D=class{ellipse(){}arc(){}rect(){}}
globalThis.document={createElement(){const c={width:0,height:0};c.c=context(c);c.getContext=()=>c.c;made.push(c);return c}}
const {build,strike}=await import('../src/december/metr.ts')
const {steps}=await import('../src/december/marbles.ts')
const art={paving:{name:'paving'},riser:{name:'riser'}}
const run=()=>{const calls=[];for(let done=false;!done;){made.length=0;done=build(art);calls.push(made.map(c=>c.c.drawn))}return calls}

test('The stairs are cut one slab a picture, not all 32 pieces of stone at once',()=>{
  const calls=run(),slabs=calls.slice(0,2*(steps+3))
  for(const call of slabs){assert.equal(call.length,1);assert.ok(call[0].length<=4,'pieces in one picture: '+call[0].length)}
  // By day and by night the same stones.
  assert.deepEqual(slabs.slice(0,steps+3),slabs.slice(steps+3))
  assert.equal(slabs.flat(2).filter(([image])=>image===art.riser).length,2*4*steps)
  // All of it is there in time, even at 30 pictures a second.
  assert.ok(calls.length/30<1.9-.24)
  assert.ok(build(art))
})

test('Cleared away halfway, the stone is cut afresh from the first slab',()=>{
  const whole=(strike(),run())
  strike();for(let i=0;i<5;i++)build(art)
  strike()
  assert.deepEqual(run(),whole)
})
