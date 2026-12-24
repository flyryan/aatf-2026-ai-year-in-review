import test from 'node:test'
import assert from 'node:assert/strict'

// A canvas that only writes down what is drawn.
const log=[]
const gradient={addColorStop(){}}
const paper=()=>new Proxy({globalAlpha:1},{
  get:(o,k)=>k in o?o[k]:k==='measureText'?s=>({width:s.length*9}):(...a)=>{log.push(k+' '+a.map(x=>typeof x==='object'?'*':x).join(' '));return /Gradient$/.test(k)?gradient:k==='getImageData'?{data:new Uint8ClampedArray(4*a[2]*a[3]),width:a[2],height:a[3]}:undefined},
  set(o,k,v){o[k]=v;return true}
})
globalThis.Path2D=class{moveTo(){}lineTo(){}quadraticCurveTo(){}bezierCurveTo(){}arc(){}ellipse(){}closePath(){}rect(){}addPath(){}}
globalThis.document={createElement(){const c=paper();const o={width:0,height:0,getContext:()=>c};return o}}
globalThis.window=globalThis;globalThis.location={search:''}
const {prepareWinter}=await import('../src/may/winter.ts')
const art=()=>new Proxy({},{get:(o,k)=>o[k]??={width:1600,height:900,naturalWidth:1600,naturalHeight:900,name:k}})

test('April’s winter room is drawn ahead a piece at a time, and comes out the same',async()=>{
  prepareWinter(art())
  const whole=log.splice(0)
  const pieces=[];let last=0
  await prepareWinter(art(),async()=>{pieces.push(log.length-last);last=log.length})
  pieces.push(log.length-last)
  assert.deepEqual(log,whole)
  // Whole, this held an iPad's picture for ten frames.
  assert.ok(Math.max(...pieces)<whole.length/9,pieces.join())
})
