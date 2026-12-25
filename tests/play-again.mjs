import test from 'node:test'
import assert from 'node:assert/strict'

// The player in Safari, without a browser. A play() that comes while the sound is on its way
// back from its end gets lost, as WebKit's does. The clock only moves when we say so.
let now=0,at=0,moves=0,frames=new Map(),ids=0
const elements=new Map()
class Node extends EventTarget{
  style={setProperty(){}};dataset={};classList={add(){},remove(){},toggle(){},contains:()=>false}
  textContent='';clientWidth=640;clientHeight=360;width=0;height=0
  getContext(){return {save(){},restore(){}}}
  setAttribute(){}removeAttribute(){}append(){}remove(){}focus(){}
}
class Sound extends Node{
  paused=true;ended=false;seeking=false;error=null;readyState=4
  get currentTime(){return at}set currentTime(v){at=v;moves++}
  async play(){this.paused=false}
  pause(){this.paused=true}
}
const sound=new Sound(),get=id=>elements.get(id)??elements.set(id,new Node()).get(id)
Object.defineProperty(globalThis,'navigator',{value:{vendor:'Apple Computer, Inc.'},configurable:true})
Object.assign(globalThis,{
  document:Object.assign(new Node(),{body:new Node(),hidden:false,fullscreenEnabled:false,getElementById:id=>id==='still'?null:get(id),createElement:()=>new Node(),
    querySelector:s=>s==='.invitation'?get(s):null,querySelectorAll:()=>[]}),
  location:{hash:'#t=3',search:''},devicePixelRatio:1,matchMedia:()=>Object.assign(new Node(),{matches:false}),Audio:function(){return sound},HTMLButtonElement:Node,
  requestAnimationFrame:f=>{frames.set(++ids,f);return ids},cancelAnimationFrame:id=>frames.delete(id)})
globalThis.window=Object.assign(new Node(),{document,navigator:{maxTouchPoints:0},setTimeout:()=>0,clearTimeout(){}})
performance.now=()=>now
const turn=seconds=>{now+=1000*seconds;if(!sound.paused)at+=seconds;const due=[...frames.values()];frames.clear();for(const f of due)f(now)}
const {player}=await import('../src/overture/player.ts')
player({length:20,cues:[[0,'First']],playLabel:'Play',score:'score.m4a',load:async()=>({resize(){},prepare(){},frameAt(){}})})
for(let i=0;i<5;i++)await new Promise(go=>setImmediate(go))
const state=()=>document.body.dataset.state,shown=()=>get('elapsed').textContent.split(' ')[0]
const slide=t=>{get('position').value=String(t);get('position').dispatchEvent(new Event('input'))}

test('At the end the sound waits at its start, so that Play again never plays into a jump',()=>{
  get('play').onclick()
  for(const end of [()=>{at=19.99;turn(.1)},()=>slide(20)]){
    end();assert.equal(state(),'end');assert.equal(shown(),'0:20');assert.equal(at,0);assert.equal(sound.paused,true)
    moves=0;get('replay').onclick();assert.equal(moves,0);assert.equal(sound.paused,false);assert.equal(state(),'playing')
    turn(1);assert.equal(shown(),'0:01')
  }
})

test('From the end the sound follows to wherever somebody goes',()=>{
  slide(20);assert.equal(at,0)
  slide(12);assert.equal(at,12);assert.equal(shown(),'0:12')
  // Loaded afresh while the film stands at its end, it stays at its start.
  slide(20);sound.dispatchEvent(new Event('loadedmetadata'));assert.equal(at,0)
})
