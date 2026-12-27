import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {start,landing} from '../src/ending/timing.ts'
import {begin,share,some} from '../src/ending/steps.ts'

// Whoever watches the film comes into the ending without a halt, however he got there: faster,
// after a pause, after a jump. What the landing is built of is a stand-in here.
const canvas=()=>{
  const c={width:300,height:150,style:{},dataset:{},addEventListener(){}},pen=new Proxy({canvas:c,measureText:s=>({width:s.length*50}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})},
    {get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}})
  c.getContext=()=>pen
  return c
}
const page={baseURI:'http://film/',hidden:false,body:{dataset:{},classList:{contains:()=>false}},createElement:canvas,querySelector:()=>null,getElementById:()=>null,querySelectorAll:()=>[],fonts:{load:async()=>[]},addEventListener(){}}
Object.assign(globalThis,{innerWidth:1280,innerHeight:720,location:{search:'',hash:''},HTMLCanvasElement:class{},Image:class{},document:page,
  Path2D:class{ellipse(){} moveTo(){} lineTo(){} bezierCurveTo(){} quadraticCurveTo(){} closePath(){} arc(){} arcTo(){} rect(){} roundRect(){} addPath(){}}})
const config={server:{middlewareMode:true,hmr:false,ws:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'}
const server=await createServer(config)
test.after(()=>server.close())
const {Ending}=await server.ssrLoadModule('/src/ending/reel.ts')
const pause=(ms=0)=>new Promise(go=>setTimeout(go,ms))
const until=async(there,what)=>{for(let n=0;!there();n++){assert.ok(n<4000,what);await pause(1)}}

// A film whose landing takes `calls` steps. Every third only waits.
const film=(calls=1150,o={})=>{
  const seen={steps:0,released:0,opened:0},first={done:false,frameAt(){},whole:()=>first.done,step(){if(first.done)return;if(++seen.steps>=calls)first.done=true;return seen.steps%3?'work':'wait'}}
  const f=Object.assign(Object.create(Ending.prototype),{first,played:0,hurrying:false,lands:landing,over:landing+3,until:'credits',broken:new Set(),last:0,december:{frameAt(){},prepareNext(){}},screen:{dispatchEvent(){}},page:{},stage:{},fit(){},open(){seen.opened++},release(){seen.released++},...o})
  return {f,first,seen}
}
test('at twice the speed the landing has as many seconds to be built in',()=>{
  const last=rate=>{
    page.body.dataset.rate=String(rate)
    const {f,first,seen}=film(Infinity);let clock=0
    // From two minutes of the clock before it on, sixty pictures a second.
    for(let picture=0;picture<120*60;picture++)f.prepareNext(start-120*rate+picture*rate/60)
    delete page.body.dataset.rate
    return seen.steps
  }
  const [one,two]=[last(1),last(2)]
  assert.ok(one>begin*60&&Math.abs(two/one-1)<.02,'steps at once and twice the speed: '+one+' and '+two)
})
test('and in each picture the share that belongs to the seconds that are left',()=>{
  const spent=rate=>{page.body.dataset.rate=String(rate);let now=0;some(()=>{now+=.01;return 'work'},20,()=>now);delete page.body.dataset.rate;return now}
  assert.ok(Math.abs(spent(1)-share(20))<.05);assert.ok(Math.abs(spent(2)-share(10))<.05,'ten seconds are left: '+spent(2))
})
test('what is only seen much later never hurries, however close the landing is',()=>{
  const spent=(grace,t=-1)=>{
    const {f,first}=film(Infinity),now=performance.now;let ms=0;first.grace=grace&&(()=>grace);first.step=()=>{ms+=.01;return 'work'}
    performance.now=()=>ms;try{f.prepareNext(start+t)}finally{performance.now=now}
    return ms
  }
  for(const [ms,wanted] of [[spent(),share(1)],[spent(46),share(begin)],[spent(46,.5),share(begin)],[spent(3,2),share(3)],[spent(undefined,2),0]])assert.ok(Math.abs(ms-wanted)<.05,ms+' ms of a picture, not '+wanted)
})
