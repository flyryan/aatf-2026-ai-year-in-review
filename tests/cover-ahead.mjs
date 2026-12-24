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
const page=Object.assign(new Node(),{body:new Node(),hidden:false,fullscreenEnabled:false,getElementById:get,createElement:()=>new Node(),querySelectorAll:()=>[],
  querySelector:s=>s.includes('film-audio')?{content:'score.m4a'}:s.includes('film-cels')?{content:JSON.stringify(manifest)}:s==='.invitation'?get(s):null})
Object.assign(globalThis,{document:page,location:{search:'',hash:''},devicePixelRatio:1,matchMedia:()=>Object.assign(new Node(),{matches:false}),
  window:Object.assign(new Node(),{document:page,navigator:{maxTouchPoints:0},setTimeout:f=>timers.push(f),clearTimeout(){}}),Audio:Node,HTMLButtonElement:Node,
  Image:class{complete=false;src='';naturalWidth=0;async decode(){if(this.src){this.complete=true;this.naturalWidth=8}}},
  requestAnimationFrame:f=>frames.push(f),cancelAnimationFrame(){}})
globalThis.HTMLImageElement=Image
const {loadCels,scene,streaming}=await import('../src/overture/stream.ts')
const {player}=await import('../src/overture/player.ts')
const settled=async()=>{for(let i=0;i<9;i++)await new Promise(r=>setImmediate(r))}

test('The cover brings the first scenes before anyone presses Play, and no more',async()=>{
  assert.ok(streaming)
  const art=await loadCels('month',names),has=()=>names.filter(n=>art[n].src)
  let built=0
  scene(-1,[art.room]);scene(0,[art.room,art.title]);scene(3.14,[art.article],()=>{built++});scene(9,[art.quote]);scene(20,[art.city])
  player({length:60,cues:[[0,'First']],playLabel:'Play',score:'score.m4a',load:async()=>({resize(){},prepare(){},frameAt(){}})})
  await settled()
  const turn=async()=>{now+=40;const due=frames;frames=[];for(const f of due)f(now);await settled()}
  for(let i=0;i<5;i++)await turn()
  // Someone who goes straight to a chapter has the line to themselves.
  assert.deepEqual(has(),[])
  for(const f of timers.splice(0))f()
  await settled()
  for(let i=0;i<20;i++)await turn()
  assert.deepEqual(has(),['room','title','article','quote'])
  assert.equal(built,1)
})
