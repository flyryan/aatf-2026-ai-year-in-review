import test from 'node:test'
import assert from 'node:assert/strict'

// The player, when Safari's graphics process stops and comes back. tests/kept.mjs looks at the
// pictures. Here it is about the order: first everything kept is forgotten, then the scene is
// prepared again, and only then somebody paints. Sound and picture wait for each other.
// The film, the pauses of its scenes and every wait below go by one clock, which only `turn` and
// `wait` move on. So a slow machine sees the same film as a quick one.
const log=[],ears=[],elements=new Map();let frames=new Map(),ids=0,now=0,down=false,refuses=false
class Node extends EventTarget{
  style={setProperty(){}};dataset={};classList={add(){},remove(){},toggle(){},contains:()=>false}
  textContent='';clientWidth=640;clientHeight=360
  getContext(kind){if(kind!=='2d'){if(refuses)return null;ears.push(this)}return {canvas:this,save(){},restore(){},getTransform(){},setTransform(){},getLineDash(){},setLineDash(){},isContextLost:()=>down}}
  // Another width empties a canvas. The visible one must not stand empty for as long as anything is still missing.
  #width=640;get width(){return this.#width}set width(w){if(w!==this.#width&&this===elements.get('screen'))log.push('started over');this.#width=w}
  setAttribute(){}removeAttribute(){}append(){}remove(){}focus(){}
}
class Sound extends Node{
  paused=true;ended=false;seeking=false;error=null;readyState=4;currentTime=0
  async play(){if(this.paused){this.paused=false;log.push('sound on')}}
  pause(){if(!this.paused){this.paused=true;log.push('sound off')}}
}
const sound=new Sound(),get=id=>elements.get(id)??elements.set(id,new Node()).get(id)
const page=Object.assign(new Node(),{body:new Node(),hidden:false,fullscreenEnabled:false,getElementById:get,createElement:()=>new Node(),querySelectorAll:()=>[],
  querySelector:s=>s.includes('film-audio')?{content:'score.m4a'}:s==='.invitation'?get(s):null})
Object.assign(globalThis,{document:page,location:{search:'',hash:'#t=3'},devicePixelRatio:1,matchMedia:()=>Object.assign(new Node(),{matches:false}),
  Audio:function(){return sound},HTMLButtonElement:Node,HTMLImageElement:class{},requestAnimationFrame:f=>{frames.set(++ids,f);return ids},cancelAnimationFrame:id=>frames.delete(id),
  window:Object.assign(new Node(),{document:page,navigator:{maxTouchPoints:0},setTimeout:()=>0,clearTimeout(){}})})
performance.now=()=>now
const alarms=new Map(),set=again=>(f,ms=0)=>{alarms.set(++ids,{f,at:now+ms,every:again&&ms});return ids},clear=id=>{alarms.delete(id)}
Object.assign(globalThis,{setTimeout:set(false),setInterval:set(true),clearTimeout:clear,clearInterval:clear})
const {player}=await import('../src/overture/player.ts'),{scene}=await import('../src/overture/stream.ts'),{emptied}=await import('../src/overture/kept.ts')
let whole=true,open,plate='painted',ahead=async()=>{}
emptied(()=>{log.push('forgotten');plate=undefined})
player({length:60,cues:[[0,'First']],playLabel:'Play',score:'',async load(){
  scene(0,[],async()=>{if(!whole)await new Promise(go=>{open=go});plate='painted';log.push('prepared')})
  scene(40,[],pause=>ahead(pause),5)
  return {resize(){},prepare(){},frameAt(t){log.push(plate?'picture':'empty picture');at=t}}
}})
let at
const settle=async()=>{for(let i=0;i<8;i++)await new Promise(go=>setImmediate(go))}
const wait=async ms=>{
  const end=now+ms
  for(;;){
    const [id,next]=[...alarms].reduce((a,b)=>b[1].at<a[1].at?b:a,[0,{at:Infinity}])
    if(next.at>end)break
    now=next.at
    if(next.every)next.at+=next.every;else alarms.delete(id)
    next.f();await settle()
  }
  now=end
}
const turn=async(n=1)=>{for(let i=0;i<n;i++){await wait(1000/60);if(!sound.paused)sound.currentTime+=1/60;const due=[...frames.values()];frames.clear();for(const f of due)f(now);await settle()}}
const stop=()=>{for(const kind of ['webglcontextlost','webglcontextrestored'])for(const el of ears)el.dispatchEvent(new Event(kind,{cancelable:true}))}
const forgotten=()=>log.lastIndexOf('forgotten')
await settle()

test('a film that stands still shows its picture anew, by itself, once its scene is prepared again',async()=>{
  assert.equal(ears.length,1,'one canvas listens for all')
  log.length=0;whole=false;stop();await settle()
  assert.equal(log[0],'forgotten','first everything kept is let go')
  assert.ok(!log.includes('prepared'))
  whole=true;open();await settle()
  assert.ok(log.indexOf('prepared')>forgotten())
  assert.equal(log.at(-1),'picture','and the last thing is a whole picture')
  const over=log.indexOf('started over')
  assert.ok(over>log.indexOf('prepared'),'the picture from before stays until the new one can be painted')
  assert.equal(log.slice(over).join(),'started over,started over,picture','and then the canvas gets another width and its own again')
  assert.ok(!log.includes('sound on'),'it stays paused')
  assert.equal(Math.round(at),3)
})
test('a film that plays holds sound and picture together, and goes on by itself',async()=>{
  get('play').onclick();await settle();await turn(30)
  assert.equal(page.body.dataset.state,'playing')
  assert.ok(!sound.paused)
  const before=sound.currentTime
  log.length=0;whole=false;stop();await settle();await turn(20)
  assert.ok(sound.paused,'the sound does not run ahead of a picture that isn’t there')
  assert.equal(sound.currentTime,before)
  whole=true;open();await settle();log.length=0;await turn(30)
  assert.equal(page.body.dataset.state,'playing')
  assert.ok(!sound.paused&&sound.currentTime>before,'it plays on without anybody')
  assert.ok(Math.abs(at-sound.currentTime)<.05,'and the picture is where the sound is')
  assert.ok(log.length&&log.every(l=>l==='picture'),'no picture is empty any more')
})
test('the next stop finds everything as the first one did',async()=>{
  log.length=0;stop();await settle();await turn(5)
  assert.equal(log.filter(l=>l==='forgotten').length,1)
  assert.equal(log.filter(l=>l==='prepared').length,1)
  assert.equal(log.at(-1),'picture');assert.ok(!sound.paused)
})
test('a scene ahead that is only half painted starts over, and nothing of the first half comes after it',async()=>{
  const pieces=[],said=[],say=console.error;let times=0
  console.error=(...what)=>said.push(what);process.on('unhandledRejection',e=>said.push(e))
  ahead=async pause=>{const mine=++times;for(let i=0;i<4;i++){await pause?.();pieces.push(mine)}}
  const until=async there=>{for(let i=0;i<900&&!there();i++)await turn()}
  await until(()=>pieces.length>1)
  // The second stop comes while the scene is being prepared again.
  for(const nth of [1,2]){
    stop();await settle()
    const before=pieces.length
    assert.ok(pieces.filter(n=>n===nth).length<4,'it was interrupted')
    await until(()=>pieces.length>before);assert.equal(pieces[before],nth+1)
    if(nth===2){await until(()=>pieces.length>=before+4);await turn(5);assert.deepEqual(pieces.slice(before),[3,3,3,3])}
  }
  await turn(30);console.error=say
  assert.equal(times,3,'and then it is ready')
  assert.ok(sound.currentTime<40,'all of that before the film got there')
  assert.deepEqual(said,[]);assert.equal(page.body.dataset.state,'playing')
})

// In Chrome the film's own canvas is lost and back as well, half a second later and before WebGL.
const hear=(kind,el=get('screen'))=>el.dispatchEvent(new Event(kind,{cancelable:true}))
const count=what=>log.filter(l=>l===what).length
const timers=()=>alarms.size
const falls=()=>{down=true;hear('webglcontextlost',ears[0]);hear('contextlost')}
test('one stop is over once, when WebGL is back, and nothing goes on waiting',async()=>{
  assert.equal(timers(),0)
  log.length=0;falls();down=false;hear('contextrestored');await settle()
  assert.equal(count('forgotten'),0,'WebGL gets the time to tell first')
  hear('webglcontextrestored',ears[0]);await settle()
  assert.equal(count('forgotten'),1);assert.equal(timers(),0)
  await wait(2300);assert.equal(count('forgotten'),1)
})
test('after a second stop WebGL stays away, and the film is whole again all the same, once',async()=>{
  get('play').onclick();await settle();log.length=0;refuses=true
  falls();down=false;hear('contextrestored');await settle();assert.equal(count('forgotten'),0)
  await wait(1700);await settle()
  assert.equal(count('forgotten'),1);assert.equal(count('prepared'),1);assert.equal(log.at(-1),'picture')
  assert.equal(timers(),1,'nothing is lost any more, so nobody looks. Only the listener is still to be tried anew')
  await wait(2600);assert.equal(count('forgotten'),1,'it gets no WebGL, and that is no stop');assert.equal(timers(),0)
  // The listening canvas is deaf from now on. The next stop is heard by the film's own.
  log.length=0;down=true;hear('contextlost');down=false;hear('contextrestored');await wait(1700);await settle()
  assert.equal(count('forgotten'),1);assert.equal(log.at(-1),'picture')
  refuses=false
  // Whenever WebGL does come, everything is done as ever, for the scenes that need it.
  log.length=0;hear('webglcontextrestored',ears[0]);await settle()
  assert.equal(count('forgotten'),1);assert.equal(log.at(-1),'picture');assert.equal(timers(),0)
})
test('without any word it is looked after every two seconds, for as long as the canvas is lost',async()=>{
  log.length=0;refuses=true;falls();await wait(2200);assert.equal(count('forgotten'),0);assert.equal(timers(),2)
  down=false;await wait(2100);await settle()
  assert.equal(count('forgotten'),1);assert.equal(log.at(-1),'picture');assert.equal(timers(),0)
})
test('when WebGL can be had again after four seconds, the listener is made anew, and all of it happens once more for the scenes that need it',async()=>{
  await wait(2000);assert.equal(timers(),0)
  log.length=0;refuses=false;const before=ears.length;falls();down=false;hear('contextrestored')
  await wait(1700);assert.equal(count('forgotten'),1);assert.equal(ears.length,before,'none while the old one may still come back')
  await wait(2600);await settle();assert.equal(ears.length,before+1);assert.equal(count('forgotten'),2);assert.equal(log.at(-1),'picture');assert.equal(timers(),0)
})
