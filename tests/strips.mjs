import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Safari takes 20 to 30 milliseconds a picture for a painting that is cut into many strips, unless
// it is a bitmap (plates.ts). This file plays Safari, tests/plates.mjs everybody else.
Object.defineProperty(Navigator.prototype,'vendor',{value:'Apple Computer, Inc.',configurable:true})
const ears={webglcontextlost:[],webglcontextrestored:[]},tell=k=>ears[k].forEach(f=>f({preventDefault(){}}))
let cuts=new Map
class Canvas{
  addEventListener(k,f){ears[k].push(f)}
  getContext(kind){return kind==='2d'?context(this):undefined}
}
const context=canvas=>new Proxy({canvas,globalAlpha:1,drawImage(im,...at){
  if(at.length===8&&im.name)cuts.set(im.name,(cuts.get(im.name)??new Set).add(at.slice(0,4).join()))
}},{get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}})})
globalThis.document={createElement:()=>new Canvas,querySelector:()=>null}
globalThis.Path2D=class{constructor(){return new Proxy(this,{get:()=>()=>{}})}}
const {ahead,cut,source}=await import('../src/overture/plates.ts')
const settle=()=>new Promise(setImmediate)
function loader(){
  const made=[]
  return {made,load:async image=>{const b={image,closed:false,close(){b.closed=true}};made.push(b);return b}}
}

test('After a jump into the middle of its scene, a painting that is cut into strips still gets its bitmap',async()=>{
  const {made,load}=loader(),train=cut({}),yard={},update=ahead([[7,18,yard,train]],load)
  update(12);assert.equal(source(train),train)
  await settle()
  assert.deepEqual(made.map(b=>b.image),[train]);assert.equal(source(train),made[0]);assert.equal(source(yard),yard)
  for(let t=12;t<18;t+=.1)update(t)
  await settle();assert.equal(made.length,1);assert.equal(source(train),made[0])
  update(18);assert.equal(source(train),train);await settle();assert.ok(made[0].closed)
  // Gone again before it was ready.
  update(12);update(90);await settle()
  assert.equal(source(train),train);assert.ok(made.every(b=>b.closed))
})

test('Played up to, it gets one bitmap, at the same moment as before',async()=>{
  const {made,load}=loader(),train=cut({}),update=ahead([[7,18,train]],load)
  update(3.9);await settle();assert.equal(made.length,0)
  for(let t=4;t<18;t+=.1){update(t);await settle()}
  assert.equal(made.length,1);assert.equal(source(train),made[0])
  update(18);await settle();assert.ok(made[0].closed)
})

test('After a stop of the graphics it is drawn from the file, and then from a new bitmap',async()=>{
  const {made,load}=loader(),train=cut({}),update=ahead([[7,18,train]],load)
  update(12);await settle()
  tell('webglcontextlost');assert.equal(source(train),train)
  update(12.1);await settle();assert.equal(source(train),train);assert.equal(made.length,1)
  tell('webglcontextrestored')
  update(12.2);await settle();assert.equal(source(train),made[1]);assert.ok(made[0].closed)
  update(18)
})

test('What the rail yard cuts into many strips is marked in the list of June',async()=>{
  const {yard}=await import('../src/june/yard.ts'),{cels}=await import('../src/june/art.ts'),{yardCues}=await import('../src/june/timing.ts')
  const art=Object.fromEntries(cels.map(name=>[name,{name,width:1062,height:887}])),many=new Set
  for(const [w,h] of [[390,844],[1920,1080]])for(let t=yardCues.from;t<yardCues.to;t+=.1){
    cuts=new Map;yard(context({width:w,height:h}),w,h,t,false,art)
    for(const [name,pieces] of cuts)if(pieces.size>40)many.add(name)
  }
  const marked=[...readFileSync(new URL('../src/june/reel.ts',import.meta.url),'utf8').matchAll(/\bcut\(a(?:\.(\w+)|\['([^']+)'\])\)/g)].map(m=>m[1]??m[2])
  assert.deepEqual([...many].sort(),marked.sort())
})
