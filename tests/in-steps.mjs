import test from 'node:test'
import assert from 'node:assert/strict'
import {spread} from '../src/overture/stream.ts'
import {prepareSpecimen} from '../src/april/specimen.ts'
import {Coast} from '../src/january/coast.ts'
import {course,prepareCourse} from '../src/november/finale/course.ts'
import {foley} from '../src/november/finale/stage.ts'

// Every sheet writes down what is drawn on it. What it is asked for by the pixel
// is a pale pattern, so April finds its clear panes and January something to trace.
const sheets=[]
const context=canvas=>{
  const log=canvas.log
  return new Proxy({canvas},{
    get:(o,name)=>name in o?o[name]:(...v)=>{
      log.push([name,...v.map(x=>typeof x!=='object'?x:x?.log?['a sheet',x.log.length]:x?.data?['pixels',x.data.reduce((a,b)=>(a*31+b)|0,7)]:'object')])
      if(name==='getImageData')return {data:Uint8ClampedArray.from({length:v[2]*v[3]*4},(_,i)=>255-(i>>2)%45)}
      if(name==='measureText')return {width:9}
      return {addColorStop:(...v)=>log.push(['stop',...v]),setTransform(){}}
    },
    set:(o,name,value)=>{log.push([name,typeof value==='object'?'object':value]);return true}
  })
}
const made=()=>{const canvas={log:[]},c=context(canvas);canvas.getContext=()=>c;return canvas}
globalThis.Path2D=class{constructor(){return new Proxy(this,{get:()=>()=>{}})}}
globalThis.DOMMatrix=class{scale(){return this}}
globalThis.document={createElement(){const canvas=made();sheets.push(canvas.log);return canvas}}
const taken=()=>sheets.splice(0).map(log=>JSON.stringify(log))

test('A preparation takes one step between two pictures, and a jump has it all at once',async()=>{
  const log=[],work=function*(){for(const step of ['cut','light','wall']){log.push(step);yield}log.push('done')}
  assert.equal(spread(work()),undefined)
  assert.deepEqual(log.splice(0),['cut','light','wall','done'])
  let next
  const ready=spread(work(),()=>new Promise(resolve=>{next=resolve}))
  for(const seen of [['cut'],['light'],['wall'],['done']]){
    assert.deepEqual(log.splice(0),seen)
    next();await new Promise(setImmediate)
  }
  await ready
})

test('The glass butterfly is cut out a wing a step, and comes out the same',()=>{
  taken()
  const glass=()=>{const g=prepareSpecimen({width:2000});taken();return g}
  const jump=glass(),wings=jump.wings,whole=taken()
  assert.equal(wings.length,4);assert.ok(wings.every(w=>w.pins.length))
  const play=glass();let n=0
  for(const _ of play.prepare())n++
  assert.equal(n,4);assert.deepEqual(taken(),whole)
  assert.deepEqual(play.wings.map(w=>w.pins),wings.map(w=>w.pins));assert.equal(sheets.length,0)
  // A jump in the middle finishes it. The steps then leave that one alone.
  const both=glass(),steps=both.prepare();steps.next();steps.next()
  const early=both.wings;while(!steps.next().done);
  assert.equal(both.wings,early)
})

test('The golf course is laid out before it is seen, a sheet a step, and comes out the same',()=>{
  taken()
  const c=made().getContext(),picture=a=>{course(c,foley.strike,a,-400,-320,800,640);return taken()}
  const jump={headland:{}},play={headland:{}},both={headland:{}}
  const whole=picture(jump).slice(0,5)
  assert.ok(whole[1].length>300000)
  let n=0;for(const _ of prepareCourse(play))n++
  assert.equal(n,7);assert.deepEqual(taken(),whole)
  // The picture itself has nothing left to lay out, and neither has the next scene.
  const laid=sheets=>sheets.filter(sheet=>whole.includes(sheet)).length
  assert.equal(laid(picture(play)),0)
  assert.equal(prepareCourse(play).next().done,true)
  // A jump in the middle lays it all out. The steps then change nothing.
  const steps=prepareCourse(both);steps.next();taken()
  assert.equal(laid(picture(both)),5)
  while(!steps.next().done);
  taken();assert.equal(laid(picture(both)),0)
})

test('The pencil sketch of the coast is drawn in steps, and comes out the same',async()=>{
  const art=()=>({coast:{},plaster:{},meadow:{width:1024},trail:{width:1024}})
  const jump=new Coast(art());taken()
  jump.postcard(1366,1024);const whole=taken()
  const play=new Coast(art());taken()
  let n=0;await play.prepaint(1366,1024,async()=>{n++})
  assert.ok(n>=9);assert.deepEqual(taken(),whole)
  assert.equal(JSON.stringify(play.postcard(1366,1024).log),whole.at(-1))
})
