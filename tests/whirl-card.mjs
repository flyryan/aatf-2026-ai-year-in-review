import test from 'node:test'
import assert from 'node:assert/strict'
import {acted,browser,faulty,stop} from './lib/graphics.mjs'
browser(()=>[96,96])
const {prepareWhirl,releaseWhirl,whirl}=await import('../src/november/finale/whirl.ts')

// What the whirl draws at this moment: lamps and trails by themselves, and all by the card.
const picture=t=>{
  const c=document.createElement('canvas').getContext('2d',{alpha:false}),all=acted(()=>whirl(c,1280,720,t)).map(a=>a.what)
  const count=what=>all.filter(a=>a.startsWith(what)).length
  return {lamps:count('drawImage Canvas 42x42'),trails:count('stroke'),card:count('3D'),laid:count('drawImage Canvas 300x150')}
}
const prepared=()=>{for(let i=0;i<20;i++)prepareWhirl()}
const byCard={lamps:0,trails:0,card:2,laid:1}

test('the card draws every lamp and trail of the whirl in two goes, once all is ready',()=>{
  prepareWhirl()
  const own=picture(275)
  assert.ok(own.lamps>5000&&own.trails>5000&&!own.card,'by its own code at first')
  let steps=0
  while(!picture(275).card){prepareWhirl();assert.ok(++steps<20)}
  assert.ok(steps>3,'in small steps')
  assert.deepEqual(picture(275),byCard)
  // From far away the trails are thinner than anything one could see.
  assert.deepEqual(picture(272.2),{...byCard,card:1})
  releaseWhirl()
  assert.equal(picture(275).card,0)
  releaseWhirl()
})

test('after a stop of the graphics the whirl goes on by its own code and then by the card again',()=>{
  prepared();assert.deepEqual(picture(275),byCard)
  stop()
  assert.ok(picture(275).lamps>5000)
  prepared();assert.deepEqual(picture(275),byCard)
  releaseWhirl();assert.deepEqual(faulty(),[])
})

test('without WebGL the whirl stays with its own code',()=>{
  const own=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(kind,o){return kind==='webgl2'?null:own.call(this,kind,o)}
  try{prepared();assert.ok(picture(275).lamps>5000)}finally{HTMLCanvasElement.prototype.getContext=own;releaseWhirl()}
})
