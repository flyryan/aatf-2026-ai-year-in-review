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
  const f=Object.assign(Object.create(Ending.prototype),{first,played:0,rests:0,hurrying:false,lands:landing,over:landing+3,until:'credits',broken:new Set(),last:0,december:{frameAt(){},prepareNext(){}},screen:{dispatchEvent(){}},page:{},stage:{},fit(){},open(){seen.opened++},release(){seen.released++},...o})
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
test('a film that stands still shortly before the landing gets it ready meanwhile',async()=>{
  const {f,first}=film(300);await f.rest(start-3)
  assert.ok(first.done&&f.stands(start),'it stands when somebody goes on')
  // The script may only be on its way.
  const late=film(30),there=late.f.first;late.f.first=undefined;late.f.open=async()=>{late.seen.opened++;await pause(5);late.f.first=there}
  await late.f.rest(start-3);assert.equal(late.seen.opened,1);assert.ok(there.done)
  // And the first building of it counts as well.
  const fresh=film(30);let left=40;fresh.f.warming=(function*(){while(left--)yield left%3?'work':'wait'})()
  await fresh.f.rest(start-3);assert.ok(!fresh.f.warming&&fresh.first.done)
})
test('it stops at once when the film plays, is somewhere else, or nobody sees it',async()=>{
  for(const [name,stop] of [['plays',f=>f.prepareNext(start-2.9)],['jumps',f=>f.frameAt(start-700)],['hidden',()=>{page.hidden=true}]]){
    const {f,seen}=film(Infinity),rests=f.rest(start-3)
    await until(()=>seen.steps>20,name);stop(f);const n=seen.steps
    await rests;assert.ok(seen.steps-n<=1,name+': '+(seen.steps-n)+' more steps');page.hidden=false
  }
  // The same second drawn once more, by a window that is being resized: still one of them only.
  const {f,seen}=film(Infinity),one=f.rest(start-3);await until(()=>seen.steps>20,'one');const two=f.rest(start-3);await one
  const n=seen.steps;await until(()=>seen.steps>n+20,'the newer one goes on');f.frameAt(start-700);await two
  // Far from the landing it never begins, and a landing without anything left to do ends it.
  const far=film();await far.f.rest(start-700);assert.equal(far.seen.steps+far.seen.opened,0)
  const lost=film(Infinity);lost.f.surely={missing:true};await lost.f.rest(start-3);assert.ok(lost.seen.steps<=3,'a broken line isn’t asked for ever')
})
test('the ending hears that the film stands still before it, and only there',async()=>{
  const was={...page},heard=[],rail={value:'0',max:'2310'},screen={busy:false,getAttribute:()=>screen.busy?'true':null}
  globalThis.attached=async()=>({resize(){},frameAt(){},prepareNext(){heard.push('plays')},stands:()=>true,rest:async t=>{heard.push(t)}})
  Object.assign(page,{getElementById:id=>id==='screen'?screen:rail,createElement:()=>({getContext:()=>({getExtension:()=>null})}),
    querySelector:s=>s.includes('film-ends')?{content:'credits'}:s.includes('film-audio')?{content:'score.m4a'}:null})
  const own=await createServer({...config,plugins:[{name:'no ending',enforce:'pre',load:id=>id.endsWith('/src/ending/attach.ts')?'export const attach=globalThis.attached':undefined}]})
  try{
    const {joined}=await own.ssrLoadModule('/src/ending/join.ts'),{film:f}=joined({dispatchEvent(){}},{frameAt(){},prepareNext(){}})
    for(const t of [start-700,start+5]){f.frameAt(t);await pause(450);assert.deepEqual(heard,[],'at '+t)}
    // While pictures come it only waits, and while a jump is on its way too.
    for(let i=0;i<12;i++){f.frameAt(start-6+i*.04);await pause(40)}
    assert.deepEqual(heard,[]);screen.busy=true;await pause(600);assert.deepEqual(heard,[]);screen.busy=false
    await until(()=>heard.length,'it never hears of it');assert.equal(heard.length,1);assert.ok(Math.abs(heard[0]-(start-6+11*.04))<1e-6)
  }finally{await own.close();Object.assign(page,was);delete globalThis.attached}
})
test('however long the pause, a landing that was ready stays ready, unless nobody sees the page',async()=>{
  const {make}=await server.ssrLoadModule('/src/ending/landing/index.ts'),timers=[],own=globalThis.setTimeout
  const packs=(soon,hidden)=>{
    const f=make({canvas:{hidden:true,width:16,height:9,getContext:()=>({})},soon:()=>soon});let packed=0
    f.ready=true;f.pack=()=>{packed++};f.next=()=>undefined;page.hidden=hidden;timers.length=0
    globalThis.setTimeout=go=>{timers.push(go);return 1};const now=performance.now;let ms=now.call(performance);performance.now=()=>ms
    try{f.step(0);for(let i=0;i<20&&timers.length;i++){ms+=6000;timers.shift()()}}finally{globalThis.setTimeout=own;performance.now=now;page.hidden=false;f.gone=true}
    return packed
  }
  assert.equal(packs(true,false),0,'two minutes of pause');assert.equal(packs(false,false),1,'the film is somewhere else');assert.equal(packs(true,true),1,'the page is out of sight')
})
