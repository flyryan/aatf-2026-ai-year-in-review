import test from 'node:test'
import assert from 'node:assert/strict'

// The hosted player on its cover, without a browser. Pictures arrive at once,
// and the clock and the display only move when we say so.
const manifest={},names=['room','title','article','quote','city'];for(const n of names)manifest['month/'+n+'.webp']=['v',100]
let now=0,frames=[]
const timers=[],elements=new Map()
class Node extends EventTarget{
  style={setProperty(){}};dataset={};classList={add(){},remove(){},toggle(){}}
  textContent='';clientWidth=640;clientHeight=360;readyState=4;paused=true
  getContext(){return {}}
  setAttribute(){}removeAttribute(){}append(){}remove(){}focus(){}pause(){this.paused=true}
  async play(){this.paused=false}
}
const get=id=>elements.get(id)??elements.set(id,new Node()).get(id)
const page=Object.assign(new Node(),{fonts:[],styleSheets:[],body:new Node(),hidden:false,fullscreenEnabled:false,getElementById:get,createElement:()=>new Node(),querySelectorAll:()=>[],
  querySelector:s=>s.includes('film-audio')?{content:'score.m4a'}:s.includes('film-cels')?{content:JSON.stringify(manifest)}:s==='.invitation'?get(s):null})
Object.assign(globalThis,{document:page,location:{search:'',hash:''},devicePixelRatio:1,matchMedia:()=>Object.assign(new Node(),{matches:false}),
  window:Object.assign(new Node(),{document:page,navigator:{maxTouchPoints:0},setTimeout:f=>timers.push(f),clearTimeout(){}}),Audio:Node,HTMLButtonElement:Node,
  Image:class{complete=false;src='';naturalWidth=0;async decode(){if(this.src){this.complete=true;this.naturalWidth=8}}},
  requestAnimationFrame:f=>frames.push(f),cancelAnimationFrame(){}})
globalThis.HTMLImageElement=Image
const {loadCels,scene,streaming}=await import('../src/overture/stream.ts')
const {player}=await import('../src/overture/player.ts')
let drawn=0
const turn=async()=>{now+=40;const due=frames;frames=[];for(const f of due)f(now);await settled()}
const settled=async()=>{for(let i=0;i<9;i++)await new Promise(r=>setImmediate(r))}

test('The cover brings the first scenes before anyone presses Play, and no more',async()=>{
  assert.ok(streaming)
  const art=await loadCels('month',names),has=()=>names.filter(n=>art[n].src)
  let built=0
  scene(-1,[art.room]);scene(0,[art.room,art.title]);scene(3.14,[art.article],()=>{built++});scene(9,[art.quote]);scene(20,[art.city])
  player({length:60,cues:[[0,'First']],playLabel:'Play',score:'score.m4a',load:async()=>({resize(){},prepare(){},frameAt(){drawn++}})})
  await settled()
  for(let i=0;i<5;i++)await turn()
  // Someone who goes straight to a chapter has the line to themselves.
  assert.deepEqual(has(),[])
  for(const f of timers.splice(0))f()
  await settled()
  for(let i=0;i<20;i++)await turn()
  assert.deepEqual(has(),['room','title','article','quote'])
  assert.equal(built,1)
})

// A picture of the opening lets go of the ending, and so of what is being built there.
test('the cover holds still while a later place is on its way, and is drawn again after it',async()=>{
  let come;scene(40,[],()=>new Promise(r=>{come=r}))
  drawn=0;await turn();assert.ok(drawn>0)
  const rail=get('position');rail.value='41';rail.dispatchEvent(new Event('input'));await settled();assert.ok(come)
  drawn=0
  for(let i=0;i<5;i++){get('screen').dispatchEvent(new Event('backdropready'));await turn()}
  assert.equal(drawn,0)
  come();await settled();await turn();assert.ok(drawn>0)
})

// The answer has fallen silent, without an error (tests/insist.mjs).
test('Play or a jump during a wait asks a second time, a first jump or a pause does not',async()=>{
  const asked=[],was=globalThis.fetch
  globalThis.fetch=async url=>{asked.push(url);return new Promise(()=>{})}
  try{
    const {night}=await loadCels('month',['night']);night.decode=()=>new Promise(()=>{})
    scene(50,[night])
    const rail=get('position'),go=t=>{rail.value=String(t);rail.dispatchEvent(new Event('input'))}
    // Play, a jump into the scene, and Pause.
    get('play').onclick();go(51);get('play').onclick();await settled();assert.ok(night.src);assert.deepEqual(asked,[])
    get('play').onclick();await settled();assert.equal(asked.length,1);assert.match(asked[0],/month\/night\.webp/)
    for(let i=0;i<10;i++)get('play').onclick();go(52);await settled();assert.equal(asked.length,1)
  }finally{globalThis.fetch=was}
})
