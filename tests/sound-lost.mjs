import test from 'node:test'
import assert from 'node:assert/strict'

// The hosted player, when its sound breaks off. The sound is the clock of the
// film, so the picture has to wait for it, and it has to come back.
class Node extends EventTarget{
  style={setProperty(){}};dataset={};classList={add(){},remove(){},toggle(){}}
  textContent='';clientWidth=640;clientHeight=360
  getContext(){return {}}
  attributes={};setAttribute(k,v){this.attributes[k]=v}removeAttribute(){}append(){}remove(){}focus(){}
  before(){}contains(){return false}replaceChildren(){this.innerHTML=''}closest(){return null}matches(){return false}
}
const refuse=name=>Promise.reject(new DOMException('no',name))
// As the standard has it: one with an error refuses to play, and a load
// clears the error, stops it and starts from nothing.
class Sound extends Node{
  paused=true;ended=false;seeking=false;error=null;readyState=4;currentTime=0;muted=false;loads=0;online=true;whole=true;stands=false;allowed=true;arrives=.2;breaks=Infinity;playbackRate=1;defaultPlaybackRate=1
  play(){
    if(this.error)return refuse('NotSupportedError')
    if(!this.allowed)return refuse('NotAllowedError')
    if(this.paused){this.paused=false;this.tell('play')}
    return Promise.resolve()
  }
  pause(){if(!this.paused){this.paused=true;this.tell('pause')}}
  load(){this.loads++;this.error=null;this.paused=true;this.readyState=0;this.currentTime=0;this.playbackRate=this.defaultPlaybackRate;this.stands=false;this.due=this.arrives;this.tell('waiting')}
  tell(name){queueMicrotask(()=>this.dispatchEvent(new Event(name)))}
  fail(){this.error={code:2,message:'network'};this.due=undefined;this.tell('error')}
  pass(seconds){
    if(this.due!==undefined&&(this.due-=seconds)<=0){
      if(!this.online||!this.whole){this.fail();return}
      this.due=undefined;this.readyState=4;this.dispatchEvent(new Event('loadedmetadata'))
      if(!this.paused)this.tell('playing')
      return
    }
    if(this.paused||this.error||this.readyState<2||this.stands)return
    this.currentTime+=seconds*this.playbackRate
    if(this.currentTime>=this.breaks)this.fail()
  }
}
let now=0,frames=new Map(),timers=new Map(),sound,ids=0,dialog=null,awake=0,first
const made=[]
const elements=new Map(),get=id=>elements.get(id)??elements.set(id,new Node()).get(id)
const page=Object.assign(new Node(),{body:new Node(),hidden:false,fullscreenEnabled:false,getElementById:get,createElement:()=>{made.push(new Node());return made.at(-1)},querySelectorAll:()=>[],
  querySelector:s=>s.includes('film-audio')?{content:'score.m4a'}:s==='.invitation'?get(s):s==='dialog[open]'?dialog:null})
Object.assign(globalThis,{document:page,location:{search:'',hash:'#t=3'},devicePixelRatio:1,matchMedia:()=>Object.assign(new Node(),{matches:false}),
  Audio:function(){return sound},HTMLButtonElement:Node,requestAnimationFrame:f=>{frames.set(++ids,f);return ids},cancelAnimationFrame:id=>frames.delete(id)})
performance.now=()=>now
// One lock on the screen for as long as the film plays.
Object.defineProperty(globalThis.navigator,'wakeLock',{value:{async request(){
  let held=true;awake++
  return Object.assign(new EventTarget(),{async release(){if(held){held=false;awake--}}})
}}})
let asked=0,speed=Infinity
// Bytes arrive at so many a second of the test's own clock.
const body=()=>{
  let left=3e5
  return {getReader:()=>({cancel:async()=>{},read:()=>new Promise((go,stop)=>{
    if(!left){go({done:true});return}
    const n=Math.min(left,speed===Infinity?65536:1400);left-=n
    globalThis.window.setTimeout(()=>sound.online?go({done:false,value:new Uint8Array(n)}):stop(new TypeError('no connection')),n/speed*1000)
  })})}
}
globalThis.fetch=async()=>{asked++;if(!sound.online)throw new TypeError('no connection');return {ok:true,body:body()}}

// `asks`: who has pressed Play before the film could start, and `allowed`: whether the browser lets it sound.
async function start(t,{asks,from,allowed=true,...options}={}){
  speed=Infinity;sound=Object.assign(new Sound(),{allowed});location.hash=asks===undefined?'#t=3':'';frames=new Map();timers=new Map();elements.clear();made.length=0;page.body=new Node();awake=0;if(asks!==undefined)Object.assign(get('start').dataset,{pressed:asks,...from&&{at:from}})
  globalThis.window=Object.assign(new Node(),{document:page,navigator:{maxTouchPoints:0},setTimeout:(f,ms=0)=>{timers.set(++ids,[now+ms,f]);return ids},clearTimeout:id=>timers.delete(id)})
  globalThis.clearTimeout=globalThis.window.clearTimeout
  const {window}=globalThis;first=new EventTarget()
  for(const way of ['addEventListener','removeEventListener']){const usual=window[way];window[way]=(type,f,o)=>o?.capture?first[way](type,f,o):usual.call(window,type,f,o)}
  const {player}=await import((process.env.PLAYER??'../src/overture/player.ts')+'?'+encodeURIComponent(t.name))
  const drawn=[]
  player({length:200,cues:[[0,'First']],playLabel:'Play',score:'',load:async()=>({resize(){},prepare(){},frameAt(time){drawn.push(time)}}),...options})
  const settle=async()=>{for(let i=0;i<4;i++)await new Promise(r=>setImmediate(r))}
  await settle()
  const view={said:new Set(),drawn,press:async id=>{get(id).onclick();await settle()},says:()=>get('status').textContent,state:()=>page.body.dataset.state,at:()=>drawn.at(-1),
    async run(seconds,each){
      for(let i=0;i<Math.round(seconds*60);i++){
        now+=1000/60;sound.pass(1/60)
        for(const [id,[at,f]] of [...timers])if(at<=now){timers.delete(id);f()}
        const due=[...frames.values()];frames.clear();for(const f of due)f(now)
        await Promise.resolve();await new Promise(r=>setImmediate(r));view.said.add(view.says());each?.()
      }
    }}
  return view
}
const together=view=>()=>assert.ok(view.at()-sound.currentTime<.05||sound.readyState<2||sound.error,'the picture is at '+view.at()+', the sound at '+sound.currentTime)

test('the picture waits for a sound that broke off, and both go on together',async t=>{
  const view=await start(t);await view.press('play');await view.run(2,together(view))
  const broke=view.at();assert.ok(Math.abs(broke-5)<.05)
  sound.online=false;sound.fail();await view.run(2.5,together(view))
  assert.ok(view.at()-broke<.05,'it ran ahead to '+view.at())
  assert.equal(view.says(),'Buffering audio')
  sound.online=true;await view.run(5,together(view))
  assert.equal(sound.paused,false);assert.ok(view.at()>broke+2);assert.ok(Math.abs(view.at()-sound.currentTime)<.05)
  assert.equal(sound.muted,false);assert.equal(view.says(),'')
})
test('one broken answer costs a moment, not the rest of the sound',async t=>{
  const view=await start(t);await view.press('play');await view.run(2)
  const broke=view.at();sound.fail();await view.run(2,together(view))
  assert.equal(sound.loads,1);assert.ok(view.at()>broke+1.6);assert.equal(sound.muted,false)
})
test('without a connection it waits as long as it takes and never plays on in silence',async t=>{
  const view=await start(t);await view.press('play');await view.run(1)
  const broke=view.at();sound.online=false;sound.fail();await view.run(60)
  assert.ok(view.at()-broke<.05);assert.equal(sound.muted,false);assert.equal(view.says(),'Buffering audio')
  assert.equal(sound.loads,0,'it asks the server first')
  sound.online=true;await view.run(4,together(view));assert.ok(view.at()>broke+1)
})
test('a sound that says it plays but stands still is fetched afresh',async t=>{
  const view=await start(t);await view.press('play');await view.run(1)
  const broke=view.at();sound.stands=true;await view.run(4);assert.equal(sound.loads,0)
  await view.run(4,together(view));assert.equal(sound.loads,1);assert.ok(view.at()>broke+1);assert.ok(Math.abs(view.at()-sound.currentTime)<.05)
})
test('after a lost connection it moves again soon, even where no error is ever told',async t=>{
  const view=await start(t);await view.press('play');await view.run(1)
  const broke=view.at();sound.online=false;sound.stands=true;await view.run(30);assert.equal(sound.loads,0)
  sound.online=true;await view.run(4,together(view));assert.ok(view.at()>broke+1)
})
test('a slow line is left alone while anything still arrives',async t=>{
  const view=await start(t);await view.press('play');await view.run(1);sound.stands=true;let n=0
  await view.run(30,()=>{if(++n%60===0)sound.dispatchEvent(new Event('progress'))})
  assert.equal(sound.loads,0);sound.stands=false;await view.run(1,together(view))
})
test('a sound nobody can play lets the film go on, says so, and joins in when it returns',async t=>{
  const view=await start(t);await view.press('play');await view.run(1)
  const broke=view.at();sound.whole=false;sound.fail();await view.run(8)
  assert.ok(view.said.has('Sound unavailable. Playback will continue silently.'));assert.equal(sound.muted,true)
  const still=view.at();sound.arrives=1.5;await view.run(4,()=>assert.notEqual(view.says(),'Buffering audio'))
  assert.ok(Math.abs(view.at()-still-4)<.1);assert.ok(view.at()>broke+4);sound.arrives=.2
  sound.whole=true;globalThis.window.dispatchEvent(new Event('online'));await view.run(3)
  const joined=view.at();assert.ok(Math.abs(joined-still-7)<.5,'it lost '+(still+7-joined))
  assert.ok(Math.abs(joined-sound.currentTime)<.05);assert.equal(sound.muted,false)
  await view.run(1,together(view));assert.ok(Math.abs(view.at()-joined-1)<.05)
})
// Without WebGL 2 the film ends with December, and its sound would go on for six minutes.
test('a film that ends before its sound takes that out softly, and has it back when somebody plays again',async t=>{
  const view=await start(t,{length:12}),heard=[];sound.duration=60;sound.volume=1
  await view.press('play');await view.run(8);assert.ok(view.at()>10.9&&view.at()<11.4);assert.equal(sound.volume,1)
  await view.run(3,()=>{if(!sound.paused)heard.push(sound.volume)})
  assert.equal(view.at(),12);assert.equal(sound.paused,true);assert.ok(heard.at(-1)<.05,'it stops at '+heard.at(-1))
  assert.ok(heard.every((v,i)=>!i||heard[i-1]-v<.05&&v<=heard[i-1]),'a step in it');assert.ok(heard.filter(v=>v<1).length<32)
  await view.press('replay');await view.run(1);assert.equal(sound.paused,false);assert.equal(sound.volume,1)
})
test('a sound as long as the film, or on a phone that keeps its volume, is left alone',async t=>{
  const view=await start(t,{length:12});let set=0;sound.duration=12.4;Object.defineProperty(sound,'volume',{get:()=>1,set(){set++}})
  await view.press('play');await view.run(12);assert.equal(view.at(),12);assert.equal(set,0)
  sound.duration=60;await view.press('replay');await view.run(13);assert.equal(view.at(),12);assert.ok(set<32)
})
test('a viewer who had muted the film finds it muted when the sound returns',async t=>{
  const view=await start(t);await view.press('play');await view.press('sound');await view.run(1)
  sound.whole=false;sound.fail();await view.run(8);sound.whole=true;await view.run(12)
  assert.ok(Math.abs(view.at()-sound.currentTime)<.05);assert.equal(sound.muted,true)
})
test('a slow line that says nothing for most of a minute is only slow',async t=>{
  // WebKit at 200 kbit a second, as measured on an iPhone: after a jump 45 s
  // without a sign, and after a load 16 s until it knows the sound at all.
  const view=await start(t);speed=25000;await view.press('play');await view.run(1)
  sound.stands=true;await view.run(45);assert.equal(sound.loads,0);assert.equal(sound.muted,false);assert.equal(view.says(),'Buffering audio')
  sound.stands=false;await view.run(3,together(view));assert.ok(view.at()>6.5);assert.equal(view.says(),'')
  // Even after a real break it starts from nothing only once.
  sound.arrives=16;sound.fail();await view.run(24,together(view))
  assert.equal(sound.loads,1);assert.ok(view.at()>13);assert.equal(sound.muted,false)
})
test('on a slow line, a connection seen to fail is not waited for twice',async t=>{
  const view=await start(t);speed=25000;await view.press('play');await view.run(1)
  sound.online=false;sound.stands=true;await view.run(20);assert.equal(sound.loads,0)
  sound.online=true;await view.run(5,together(view));assert.equal(sound.loads,1);assert.ok(view.at()>5)
})
test('on a slow line, a dead sound nobody saw break is fetched afresh in the end',async t=>{
  const view=await start(t);speed=25000;await view.press('play');await view.run(1)
  sound.stands=true;await view.run(130);assert.equal(sound.loads,1);assert.ok(view.at()>5);assert.equal(sound.muted,false)
})
test('a jump while the sound is lost lands where the viewer asked for',async t=>{
  const view=await start(t);await view.press('play');await view.run(1)
  sound.online=false;sound.fail();await view.run(3)
  const jump=async at=>{get('position').value=String(at);get('position').dispatchEvent(new Event('input'));await view.run(.1)}
  await jump(90);await view.run(3);assert.ok(Math.abs(view.at()-90)<.05);await jump(60);await view.run(2)
  assert.ok(Math.abs(view.at()-60)<.05);assert.equal(view.state(),'playing')
  sound.online=true;await view.run(5,together(view));assert.ok(view.at()>61.5&&view.at()<65);assert.ok(Math.abs(view.at()-sound.currentTime)<.05)
  // The same while the film already runs in silence.
  sound.whole=false;sound.fail();await view.run(8);assert.equal(sound.muted,true);await jump(120);await view.run(2)
  assert.ok(view.at()>121);sound.whole=true;await view.run(12)
  assert.ok(view.at()>133&&view.at()<135,'it is at '+view.at());assert.ok(Math.abs(view.at()-sound.currentTime)<.05);assert.equal(sound.muted,false)
})
test('back from the background, a healthy sound is left alone and a paused film stays paused',async t=>{
  const view=await start(t);await view.press('play');await view.run(1);const at=view.at()
  // Another tab, or a locked phone: the player pauses, and nothing is drawn.
  page.hidden=true;page.dispatchEvent(new Event('visibilitychange'));now+=60000;page.hidden=false;page.dispatchEvent(new Event('visibilitychange'))
  await view.run(3);assert.equal(view.state(),'paused');assert.equal(sound.paused,true);assert.ok(view.at()-at<.05)
  const before=asked;await view.press('play');await view.run(2,together(view))
  assert.ok(view.at()>at+1.9);assert.equal(sound.loads,0);assert.equal(asked,before);assert.ok(!view.said.has('Buffering audio'))
})
test('a computer that slept wakes up without fetching the sound again',async t=>{
  const view=await start(t);await view.press('play');await view.run(1);const before=asked
  // Nobody tells the page. The clock has jumped, and the sound needs a second to start.
  now+=60000;sound.stands=true;await view.run(1);sound.stands=false;await view.run(2,together(view))
  assert.equal(sound.loads,0);assert.equal(asked,before);assert.ok(!view.said.has('Buffering audio'));assert.equal(view.state(),'playing')
})
test('the hint about the swipe makes room for the notice, and its end does not wipe it',async t=>{
  const view=await start(t);await view.press('play');await view.run(1)
  get('status').textContent='Swipe up to fill the screen'
  sound.online=false;sound.fail();await view.run(2);assert.equal(view.says(),'Buffering audio')
  get('status').textContent='Another message';await view.run(12);assert.equal(view.says(),'Another message')
})
test('the notice goes when the sound comes back by itself',async t=>{
  const view=await start(t);await view.press('play');await view.run(1)
  sound.online=false;sound.stands=true;await view.run(8);assert.equal(view.says(),'Buffering audio')
  sound.stands=false;await view.run(1);assert.equal(view.says(),'');assert.equal(sound.loads,0)
})
test('a sound that stops without a word is started again at once',async t=>{
  const view=await start(t);await view.press('play');await view.run(1)
  const broke=view.at();sound.paused=true;await view.run(.2);assert.ok(view.at()-broke<.05)
  await view.run(1,together(view));assert.equal(sound.paused,false);assert.equal(sound.loads,0);assert.ok(view.at()>broke+.6)
})
test('a call or a headset still stops the film, every time',async t=>{
  const view=await start(t)
  for(let i=0;i<3;i++){
    await view.press('play');await view.run(1);sound.pause();const at=view.at();await view.run(2)
    assert.equal(view.state(),'paused');assert.equal(sound.paused,true);assert.ok(view.at()-at<.05)
  }
})
test('a headset starts the film again as well, and the screen stays awake only while it plays',async t=>{
  const view=await start(t);assert.equal(awake,0)
  for(let i=0;i<3;i++){
    const from=view.at();sound.play();await view.run(1,together(view))
    assert.equal(view.state(),'playing');assert.ok(view.at()>from+.9);assert.equal(frames.size,1);assert.equal(awake,1)
    sound.pause();await view.run(.5)
    assert.equal(view.state(),'paused');assert.equal(frames.size,0);assert.equal(awake,0)
  }
  // Two quick presses: whatever the last one said holds.
  sound.play();sound.pause();await view.run(.5);assert.equal(view.state(),'paused');assert.equal(sound.paused,true);assert.equal(awake,0)
})
test('behind an open dialog a headset starts nothing, neither picture nor sound',async t=>{
  const view=await start(t);t.after(()=>{dialog=null})
  const at=view.at();dialog={};sound.play();await view.run(1)
  assert.equal(view.state(),'paused');assert.equal(sound.paused,true);assert.equal(view.at(),at);assert.equal(awake,0)
  dialog=null;sound.play();await view.run(1);assert.equal(view.state(),'playing')
  // What stops from outside stops, dialog or not.
  dialog={};sound.pause();await view.run(.5);assert.equal(view.state(),'paused');assert.equal(awake,0)
})
test('Play fetches a sound that had failed before it',async t=>{
  const view=await start(t);sound.fail();await view.run(.1)
  get('play').onclick();assert.equal(sound.loads,1,'an iPhone only allows it within the tap')
  await view.run(3,together(view));assert.ok(Math.abs(view.at()-sound.currentTime)<.05);assert.ok(view.at()>5);assert.equal(sound.muted,false)
})
test('a sound that breaks at the same place again and again cannot hold the film for good',async t=>{
  const view=await start(t);sound.breaks=5;await view.press('play');await view.run(20)
  assert.ok(view.at()>12,'it still stands at '+view.at())
})
test('a refusal asks for a tap, but never stops a film that already runs in silence',async t=>{
  const view=await start(t);await view.press('play');await view.run(1);sound.allowed=false;sound.fail();await view.run(1)
  assert.equal(view.state(),'paused');assert.match(view.says(),/Press Play/)
  sound.allowed=true;await view.press('play');sound.whole=false;sound.fail();await view.run(8)
  sound.whole=true;sound.allowed=false;const at=view.at();await view.run(25)
  assert.equal(view.state(),'playing');assert.ok(view.at()-at>24)
})
// ---- a film that a link has started (early.js), where nobody has touched the page yet
// Node knows no capture: those who listen first are kept apart (`start`), and hear it first here.
const press=(type,target,more={})=>{
  const e=Object.assign(new Event(type,{cancelable:true}),more);let stopped=false
  Object.defineProperty(e,'target',{value:target});e.stopImmediatePropagation=()=>{stopped=true}
  first.dispatchEvent(e);if(!stopped)globalThis.window.dispatchEvent(e)
  return !stopped
}
const offered=()=>made.some(e=>/Turn on sound/.test(e.innerHTML)),label=()=>get('sound').attributes['aria-label']
test('a link starts the film with its sound where the browser allows it',async t=>{
  const view=await start(t,{asks:'link'});await view.run(2,together(view))
  assert.equal(view.state(),'playing');assert.ok(Math.abs(view.at()-2)<.05);assert.equal(offered(),false);assert.equal(label(),'Mute')
})
test('where it doesn’t, the film runs in silence and says so, and the first press brings only the sound',async t=>{
  for(const [n,[type,target,more]] of [['click','screen'],['click','play'],['keydown','theater',{key:' '}],['keydown','theater',{key:'m'}]].entries()){
    const before=asked,view=await start({name:t.name+n},{asks:'link',allowed:false});await view.run(20)
    assert.equal(view.state(),'playing');assert.ok(Math.abs(view.at()-20)<.05,'it is at '+view.at());assert.equal(offered(),true);assert.equal(label(),'Enable sound')
    assert.equal(asked,before,'nobody looks for a lost connection');assert.deepEqual([...view.said].filter(Boolean),[])
    sound.allowed=true;get('play').closest=()=>get('play')
    assert.equal(press(type,get(target),more),false);await view.run(1,together(view))
    assert.equal(view.state(),'playing');assert.equal(sound.paused,false);assert.equal(sound.muted,false)
    assert.ok(Math.abs(sound.currentTime-21)<.05,'the sound is at '+sound.currentTime);assert.equal(offered(),false);assert.equal(label(),'Mute')
    // From then on a press is what it always was.
    assert.equal(press(type,get(target),more),true)
  }
})
test('a link with a second starts the film there, by the same rules',async t=>{
  let view=await start({name:t.name+1},{asks:'link',from:'120'});await view.run(1,together(view));assert.equal(view.state(),'playing');assert.ok(Math.abs(view.at()-121)<.05)
  view=await start({name:t.name+2},{asks:'link',from:'120',allowed:false});await view.run(1);assert.equal(offered(),true);assert.ok(Math.abs(view.at()-121)<.05)
  sound.allowed=true;press('click',get('screen'));await view.run(1,together(view));assert.equal(view.state(),'playing');assert.ok(Math.abs(sound.currentTime-122)<.05)
  page.hidden=true;t.after(()=>{page.hidden=false})
  view=await start({name:t.name+3},{asks:'link',from:'120'});await view.run(3);assert.equal(view.state(),'paused');assert.equal(view.at(),120)
  page.hidden=false;page.dispatchEvent(new Event('visibilitychange'));await view.run(1,together(view));assert.ok(Math.abs(view.at()-121)<.05)
})
test('a phone that fetches the sound only after the press has it in the middle of the film too',async t=>{
  const view=await start(t,{asks:'link',from:'120',allowed:false});Object.assign(sound,{readyState:0,currentTime:0});await view.run(2)
  assert.ok(Math.abs(view.at()-122)<.05);Object.assign(sound,{allowed:true,due:.4});press('click',get('screen'));await view.run(.3)
  assert.ok(Math.abs(view.at()-122)<.05,'the picture waits, at '+view.at());await view.run(1,together(view))
  assert.equal(view.state(),'playing');assert.equal(sound.paused,false);assert.ok(sound.currentTime>122.5&&sound.currentTime<123.2,'the sound is at '+sound.currentTime)
})
test('the other controls hear of every stop, but not of the cover',async t=>{
  let stops=0;const controls=()=>({second(){},moved(){},stopped(){stops++}}),cover=await start({name:t.name+1},{asks:'link',controls});assert.equal(stops,0)
  await cover.run(1);await cover.press('play');assert.equal(stops,1)
})
test('any other press does its work and brings the sound as well, but not one that belongs to the browser',async t=>{
  const view=await start(t,{asks:'link',allowed:false});await view.run(2);sound.allowed=true
  for(const more of [{key:'Tab'},{key:'Escape'},{key:'Shift'},{key:'r',metaKey:true}]){assert.equal(press('keydown',get('theater'),more),true);assert.equal(offered(),true)}
  // On a button Enter is followed by a click.
  const button=Object.assign(new Node(),{closest:s=>s.includes('button')?button:null});press('keydown',button,{key:'Enter'});assert.equal(offered(),true)
  assert.equal(press('keydown',get('theater'),{key:'x'}),true);await view.run(1,together(view));assert.equal(offered(),false);assert.ok(view.at()>2.9)
})
test('a press that the browser doesn’t count leaves the film running, and the next one is asked for',async t=>{
  const view=await start(t,{asks:'link',allowed:false});await view.run(2);press('click',get('screen'));await view.run(2)
  assert.equal(view.state(),'playing');assert.ok(Math.abs(view.at()-4)<.05);assert.equal(offered(),true);assert.ok(!view.said.has('Press Play to continue with sound.'))
  sound.allowed=true;press('click',get('screen'));await view.run(1,together(view));assert.equal(offered(),false);assert.ok(Math.abs(view.at()-5)<.05)
})
test('in a tab behind the others the film waits until it is seen',async t=>{
  page.hidden=true;t.after(()=>{page.hidden=false})
  const view=await start(t,{asks:'link'});await view.run(5);assert.equal(view.state(),undefined);assert.equal(sound.paused,true)
  page.hidden=false;page.dispatchEvent(new Event('visibilitychange'));await view.run(1,together(view))
  assert.equal(view.state(),'playing');assert.ok(Math.abs(view.at()-1)<.05)
  // Once. Whoever leaves later finds it paused, as always, and Play has the sound again.
  page.hidden=true;page.dispatchEvent(new Event('visibilitychange'));page.hidden=false;page.dispatchEvent(new Event('visibilitychange'));await view.run(1);assert.equal(view.state(),'paused')
})
test('a film left in silence comes back paused, and Play starts it with its sound',async t=>{
  const view=await start(t,{asks:'link',allowed:false});await view.run(2)
  page.hidden=true;page.dispatchEvent(new Event('visibilitychange'));page.hidden=false;page.dispatchEvent(new Event('visibilitychange'));await view.run(1);assert.equal(view.state(),'paused')
  sound.allowed=true;get('play').closest=()=>get('play');assert.equal(press('click',get('play')),true);await view.press('play');await view.run(1,together(view))
  assert.equal(view.state(),'playing');assert.equal(offered(),false);assert.ok(Math.abs(view.at()-3)<.05)
})
test('whoever pressed Play on the cover is still asked for another press if the sound may not start',async t=>{
  const view=await start(t,{asks:'',allowed:false});await view.run(1)
  assert.equal(view.state(),'paused');assert.match(view.says(),/Press Play/);assert.equal(offered(),false)
})
// The last one: its scene stays on the list of the loader, which all of them share.
test('a scene that still loads holds sound and picture, and is not taken for a stop from outside',async t=>{
  const {scene}=await import('../src/overture/stream.ts')
  let ready;scene(150,[],()=>new Promise(go=>{ready=go}))
  const view=await start(t);await view.press('play');await view.run(1)
  get('position').value='160';get('position').dispatchEvent(new Event('input'));await view.run(2)
  assert.equal(sound.paused,true);assert.equal(view.state(),'playing');assert.ok(view.at()<5);assert.equal(awake,1)
  ready();await view.run(1,together(view))
  assert.equal(view.state(),'playing');assert.equal(sound.paused,false);assert.ok(view.at()>160.8&&view.at()<161.1);assert.equal(awake,1)
})

test('at another speed picture, interview and a lost sound keep to it',async t=>{
  let film;const rates=new Set(),clip={sync:(_t,_on,_draw,rate)=>rates.add(rate),pause(){},visible:()=>true}
  const view=await start(t,{excerpt:{at:0,clip},controls:remote=>{film=remote;return {second(){},moved(){}}}})
  await view.press('play');film.speed(2);rates.clear();let from=view.at();await view.run(2,together(view))
  assert.ok(Math.abs(view.at()-from-4)<.1,'it played '+(view.at()-from));assert.deepEqual([...rates],[2])
  // In silence the film has a clock of its own.
  sound.whole=false;from=view.at();sound.fail();await view.run(8);assert.equal(sound.muted,true)
  assert.ok(view.at()-from<=16.1,'it goes on from where it was, and played '+(view.at()-from))
  from=view.at();await view.run(4);assert.ok(Math.abs(view.at()-from-8)<.1,'in silence it played '+(view.at()-from))
  film.speed(.75);from=view.at();await view.run(4);assert.ok(Math.abs(view.at()-from-3)<.1,'then '+(view.at()-from))
  // A sound that is loaded afresh still has the speed.
  sound.whole=true;globalThis.window.dispatchEvent(new Event('online'));await view.run(4)
  assert.equal(sound.muted,false);assert.equal(sound.playbackRate,.75);assert.ok(Math.abs(view.at()-sound.currentTime)<.05)
})
test('the other controls hear of every jump, and what they show keeps the bar',async t=>{
  let film;const jumps=[],body=new Set()
  const view=await start(t,{controls:remote=>{film=remote;return {second(){},moved:(from,to)=>jumps.push([Math.round(from),Math.round(to)])}}})
  page.body.classList={add:c=>body.add(c),remove:c=>body.delete(c),toggle(){}}
  await view.press('play');await view.run(1);film.seek(90);await view.run(1)
  assert.deepEqual(jumps.at(-1),[4,90]);await view.run(2);assert.ok(body.has('away'),'the picture is clean again')
  film.stay(true);await view.press('again');assert.deepEqual(jumps.at(-1),[93,0])
  await view.run(4);assert.equal(body.has('away'),false,'something hangs on the bar')
  film.stay(false);await view.run(2);assert.ok(body.has('away'))
})
test('a faster film asks for its pictures as many seconds ahead',async t=>{
  // One that never arrives.
  globalThis.Image=globalThis.HTMLImageElement=class{complete=false;naturalWidth=0;decode(){return new Promise(()=>{})}}
  const {scene,loadCels}=await import('../src/overture/stream.ts'),{image}=await loadCels('brand',['image'])
  scene(83,[image])
  let film;const view=await start(t,{controls:remote=>{film=remote;return {second(){},moved(){}}}})
  await view.press('play');await view.run(1);assert.equal(image.src,undefined,'80 seconds are far away')
  film.speed(2);await view.run(.1);assert.ok(image.src,'at twice the speed they are 40')
})
