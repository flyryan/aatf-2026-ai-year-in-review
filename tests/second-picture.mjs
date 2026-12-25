import test from 'node:test'
import assert from 'node:assert/strict'

// Where the film stands still, its picture is painted a second time, once the first has been on
// the screen: that takes away the thin lines a graphics card can leave in the first one. Never
// more often, never while the film plays, and never before the art of a scene is there.
const frames=new Map();let ids=0,now=0,elements,sound,quiet=false,drawn=[]
class Node extends EventTarget{
  style={setProperty(){}};dataset={};classList={add(){},remove(){},toggle(){},contains:()=>false}
  textContent='';clientWidth=640;clientHeight=360;width=640;height=360
  getContext(){return {canvas:this,save(){},restore(){}}}
  setAttribute(){}removeAttribute(){}append(){}remove(){}focus(){}
}
class Sound extends Node{
  paused=true;ended=false;seeking=false;error=null;readyState=4;currentTime=0
  async play(){this.paused=false}
  pause(){this.paused=true}
}
const get=id=>elements.get(id)??elements.set(id,new Node()).get(id)
const page=()=>Object.assign(new Node(),{body:new Node(),hidden:false,fullscreenEnabled:false,getElementById:id=>id==='still'?null:get(id),createElement:()=>new Node(),querySelectorAll:()=>[],
  querySelector:s=>s.includes('film-audio')?{content:'score.m4a'}:s==='.invitation'?get(s):null})
Object.assign(globalThis,{devicePixelRatio:1,matchMedia:()=>Object.assign(new Node(),{matches:quiet}),Audio:function(){return sound},HTMLButtonElement:Node,HTMLImageElement:class{},
  requestAnimationFrame:f=>{frames.set(++ids,f);return ids},cancelAnimationFrame:id=>frames.delete(id)})
performance.now=()=>now
const settle=async()=>{for(let i=0;i<8;i++)await new Promise(go=>setImmediate(go))}
const turn=async(n=1)=>{for(let i=0;i<n;i++){now+=1000/60;if(!sound.paused)sound.currentTime+=1/60;const due=[...frames.values()];frames.clear();for(const f of due)f(now);await settle()}}
let count=0,open
async function film({hash='',search='',reduced=false,excerpt}={}){
  frames.clear();elements=new Map();sound=new Sound();quiet=reduced;drawn=[]
  globalThis.document=page();globalThis.location={hash,search}
  globalThis.window=Object.assign(new Node(),{document,navigator:{maxTouchPoints:0},setTimeout:()=>0,clearTimeout(){}})
  const {player}=await import('../src/overture/player.ts?'+ ++count),{scene}=await import('../src/overture/stream.ts')
  // The scene at 40 waits for its art, every time.
  if(count===1){scene(0,[]);scene(40,[],()=>new Promise(go=>{open=go}),Infinity,40,()=>false)}
  player({length:60,cues:[[0,'First']],playLabel:'Play',score:'',excerpt,load:async()=>({resize(){},prepare(){},frameAt(t){drawn.push(t)}})})
  await settle()
}
const jump=t=>{const rail=get('position');rail.value=String(t);rail.dispatchEvent(new Event('input'))}
const play=()=>get('play').onclick()
const pictures=()=>drawn.splice(0)

test('a link, and a jump while the film is paused: exactly two pictures, of the same moment',async()=>{
  await film({hash:'#t=3'})
  assert.deepEqual(pictures(),[3]);await turn(30);assert.deepEqual(pictures(),[3])
  jump(12);assert.deepEqual(pictures(),[12])
  await turn();assert.deepEqual(pictures(),[],'the first picture has to have been on the screen')
  await turn(30);assert.deepEqual(pictures(),[12]);assert.equal(frames.size,0)
})
test('another jump takes the place of the second picture',async()=>{
  await film({hash:'#t=3'});await turn(5);pictures()
  jump(12);await turn();jump(14);await turn(30)
  assert.deepEqual(pictures(),[12,14,14])
})
test('while the film plays there is one picture a frame, also right after a jump',async()=>{
  await film({hash:'#t=3'});await turn(5);pictures()
  jump(12);play();pictures()
  await turn(30);let all=pictures();assert.equal(all.length,30);assert.equal(new Set(all).size,30)
  jump(20);assert.deepEqual(pictures(),[20])
  await turn(30);all=pictures();assert.equal(all.length,30);assert.equal(new Set(all).size,30)
})
test('Pause paints the picture it stops at once more, and Play before that does not',async()=>{
  await film({hash:'#t=3'});play();await turn(20)
  const at=pictures().at(-1);play();await turn(30)
  assert.deepEqual(pictures(),[at])
  play();await turn(5);play();await turn();play();pictures()
  await turn(10);assert.equal(pictures().length,10)
})
test('nothing is painted while the art of a scene is on its way, nor when it never comes',async()=>{
  await film({hash:'#t=3'});await turn(5);pictures()
  jump(12);pictures();jump(41);await turn(30);assert.deepEqual(pictures(),[])
  open();await settle();assert.deepEqual(pictures(),[41]);await turn(30);assert.deepEqual(pictures(),[41])
  jump(12);await turn(5);pictures()
  jump(42);await turn(3);open(Promise.reject(Error('no art')));await settle();await turn(30)
  assert.equal(document.body.dataset.state,'paused');assert.deepEqual(pictures(),[],'the last whole picture stays')
})
test('with reduced motion the cover stands still too. A moving cover paints itself anew anyway',async()=>{
  await film({reduced:true});await turn(30);assert.deepEqual(pictures(),[-1,-1])
  await film();await turn(60);const all=pictures();assert.ok(all.length<=31);assert.equal(new Set(all).size,all.length)
})
test('a film clip inside the film is not moved by it',async()=>{
  const asked=[];await film({hash:'#t=3',excerpt:{at:10,clip:{pause(){},sync(t,running){asked.push([t,running])}}}})
  await turn(30);pictures();asked.length=0
  jump(12);await turn(30);assert.deepEqual(asked,[[2,false]]);assert.deepEqual(pictures(),[12,12])
})
test('whoever takes single pictures of the film gets no second one in between',async()=>{
  await film({hash:'#t=3',search:'?capture'});await turn(30);assert.deepEqual(pictures(),[3])
})
