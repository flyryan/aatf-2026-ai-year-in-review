import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

// The film's own class, as Vite hands it to the page. What it paints on is a stand-in.
const canvas=()=>{
  const c={width:300,height:150,style:{},dataset:{}},pen=new Proxy({canvas:c},{get:(o,k)=>k in o?o[k]:k==='getTransform'?()=>({a:1,b:0,c:0,d:1,e:0,f:0}):k==='measureText'?()=>({width:9}):()=>({addColorStop(){},setTransform(){}}),set:(o,k,v)=>{o[k]=v;return true}})
  c.getContext=()=>pen
  return c
}
Object.assign(globalThis,{location:{search:''},HTMLImageElement:class{},DOMMatrix:class{},Path2D:class{moveTo(){} lineTo(){} bezierCurveTo(){} quadraticCurveTo(){} arc(){} ellipse(){} rect(){} roundRect(){} addPath(){} closePath(){}},
  document:{baseURI:'http://film/',createElement:canvas,querySelector:()=>null,fonts:{load:async()=>[],status:'loaded'}}})
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
test.after(()=>server.close())
const load=path=>server.ssrLoadModule('/src/'+path)
const [{November},{December},{sheets},{start:november,at,presentation},{start:december}]=await Promise.all(['november/reel.ts','december/reel.ts','november/finale/course.ts','november/timing.ts','december/timing.ts'].map(load))

const painting=()=>new Proxy({},{get:(o,k)=>o[k]??={width:2200,height:1238,naturalWidth:2200,naturalHeight:1238}})
// November right after a frame of the golf course, on the television and from close by.
const during=(seconds=316)=>{
  const seen=[],film=Object.assign(Object.create(November.prototype),{canvas:canvas(),a:painting(),inFeature:false,feature:{dispose(){seen.push('dispose')},resize(){},draw(){}},previous:{frameAt(t){seen.push(t)}}})
  film.c=film.canvas.getContext('2d')
  film.frameAt(november+presentation(seconds))
  return {film,seen}
}
const kept=()=>Object.keys(sheets).filter(k=>sheets[k])
// December without a picture of its own: only what it does before it draws.
const reel=film=>Object.assign(Object.create(December.prototype),{previous:film,insert:{release(){}},guest:{settle(){}},canvas:canvas(),c:{save(){throw Error('the picture itself')}}})
const forwards=film=>assert.throws(()=>reel(film).frameAt(december+200),/the picture itself/)

test('the golf course keeps its sheets from frame to frame',()=>{
  const {film}=during(),before=[sheets.meadow,sheets.tube]
  assert.deepEqual(kept().sort(),['meadow','tube'])
  film.frameAt(november+presentation(316.02));assert.deepEqual([sheets.meadow,sheets.tube],before)
})
test('a jump out of it lets go of them, whichever way it goes',()=>{
  for(const jump of [film=>film.frameAt(november-100),film=>film.frameAt(november+at.hydrogen-5),film=>film.frameAt(november+at.riemann+5),film=>film.frameAt(november+presentation(330)),forwards]){
    const {film}=during();assert.ok(kept().length);jump(film);assert.deepEqual(kept(),[],String(jump))
  }
})
test('a jump out of the Riemann film lets go of that, too, and only once',()=>{
  for(const jump of [film=>film.frameAt(november-100),forwards]){
    const {film,seen}=during();film.frameAt(november+at.riemann+5);assert.equal(film.inFeature,true)
    jump(film);jump(film);assert.equal(seen.filter(s=>s==='dispose').length,1,String(jump));assert.equal(film.inFeature,false)
  }
})
