import test from 'node:test'
import assert from 'node:assert/strict'

// The player only needs a page to hold its controls. Every element here
// accepts what the player does to it, and the clock moves when we say so.
function page(t,{poster=false,pressed=false,hidden=false}={}){
  const frames=new Map(),logged=[],elements=new Map()
  let id=0,now=0
  class Node extends EventTarget{
    style={setProperty(){}}
    dataset={}
    textContent=''
    clientWidth=640
    clientHeight=360
    width=0
    height=0
    classList={add(){},remove(){},contains:()=>false,toggle(){}}
    context={depth:0,save(){this.depth++},restore(){this.depth=Math.max(0,this.depth-1)}}
    getContext(){return this.context}
    setAttribute(){}
    removeAttribute(){}
    append(){}
    remove(){}
    focus(){}
    getBoundingClientRect(){return {left:0,width:this.clientWidth}}
    get parentElement(){return this.owner??=new Node()}
    get lastElementChild(){return this.inner??=new Node()}
  }
  const get=key=>elements.get(key)??elements.set(key,new Node()).get(key)
  class Track extends Node{
    paused=true
    ended=false
    seeking=false
    error=null
    readyState=4
    currentTime=0
    volume=1
    async play(){this.paused=false;this.dispatchEvent(new Event('playing'))}
    pause(){this.paused=true}
  }
  const audio=new Track()
  const page=Object.assign(new Node(),{
    body:new Node(),hidden,fullscreenEnabled:false,activeElement:null,
    getElementById:get,createElement:()=>new Node(),
    querySelector:key=>key==='.invitation'?get(key):null,querySelectorAll:()=>[]
  })
  if(pressed){get('start').dataset.pressed='';get('.invitation').textContent='Starting film'}
  const old=new Map()
  const replace={
    document:page,location:{search:'',hash:poster?'':'#t=3'},devicePixelRatio:1,matchMedia:()=>Object.assign(new Node(),{matches:false}),
    window:Object.assign(new Node(),{document:page,navigator:{maxTouchPoints:0},setTimeout:()=>0,clearTimeout(){}}),
    Audio:function(){return audio},HTMLButtonElement:Node,
    requestAnimationFrame:draw=>{frames.set(++id,draw);return id},cancelAnimationFrame:key=>frames.delete(key)
  }
  for(const [key,value] of Object.entries(replace)){
    old.set(key,Object.getOwnPropertyDescriptor(globalThis,key))
    Object.defineProperty(globalThis,key,{configurable:true,writable:true,value})
  }
  t.after(()=>{for(const [key,was] of old)if(was)Object.defineProperty(globalThis,key,was);else delete globalThis[key]})
  t.mock.method(performance,'now',()=>now)
  t.mock.method(console,'error',(...args)=>logged.push(args))
  return {audio,frames,logged,label:()=>get('.invitation').textContent,canvas:get('screen'),press:key=>get(key).onclick(),status:()=>page.body.dataset.state,
    shown:()=>get('elapsed').textContent.split(' ')[0],
    // One turn of the display. Like a browser, an error in a callback is
    // reported, and only frames that were asked for ever run.
    turn(seconds=1/60){
      now+=1000*seconds
      if(!audio.paused)audio.currentTime+=seconds
      const due=[...frames.values()];frames.clear()
      let thrown=0
      for(const draw of due)try{draw(now)}catch{thrown++}
      return {ran:due.length,thrown}
    }}
}

async function start(t,film,options){
  const view=page(t,options)
  const {player}=await import('../src/overture/player.ts?'+encodeURIComponent(t.name))
  player({length:20,cues:[[0,'First'],[10,'Second']],playLabel:'Play',score:'score.m4a',
    load:async()=>({resize(w,h){view.canvas.width=w;view.canvas.height=h},prepare(){},...film})})
  for(let i=0;i<5;i++)await new Promise(resolve=>setImmediate(resolve))
  return view
}

test('a frame that fails once does not stop the picture while the sound plays on',async t=>{
  const drawn=[];let fail=true,context
  const view=await start(t,{frameAt(time){
    if(time>=4&&fail){fail=false;context.save();context.save();throw new DOMException('broken','InvalidStateError')}
    drawn.push([time,context?.depth??0])
  }})
  context=view.canvas.getContext('2d')
  view.press('play')
  for(let i=0;i<180;i++)assert.equal(view.turn().ran,1,'the picture stopped at '+view.shown())
  assert.equal(fail,false)
  assert.equal(view.shown(),'0:05')
  assert.ok(Math.abs(drawn.at(-1)[0]-view.audio.currentTime)<1e-9)
  // A clip or camera left open by the bad frame would stay on every good one.
  assert.ok(drawn.every(([,depth])=>depth===0))
  assert.equal(view.logged.length,1)
  assert.match(String(view.logged[0][0]),/0:04/)
})

test('a scene that keeps failing passes, and the film picks up at the next good frame',async t=>{
  const drawn=[],prepared=[]
  const view=await start(t,{
    frameAt(time){if(time>=4&&time<6)throw Error('no picture');drawn.push(time)},
    prepareNext(time){if(time>=7&&time<8)throw Error('no preparation');prepared.push(time)}
  })
  view.press('play')
  for(let i=0;i<360;i++)assert.equal(view.turn().ran,1)
  assert.ok(drawn.some(time=>time>=6&&time<6.05))
  assert.ok(drawn.some(time=>time>7.4&&time<7.6))
  assert.ok(prepared.some(time=>time>=8&&time<8.05))
  assert.deepEqual(view.logged.map(([text])=>text.match(/\d+:\d+/)[0]),['0:04','0:07'])
})

test('Play still starts the sound and the loop when its own first frame fails',async t=>{
  let fail=false
  const view=await start(t,{frameAt(){if(fail){fail=false;throw Error('no picture')}}})
  fail=true
  view.press('play')
  assert.equal(view.audio.paused,false)
  assert.equal(view.turn().ran,1)
  assert.equal(view.turn().ran,1)
})

test('there is one loop, however playback is started, and it ends with a pause or the film',async t=>{
  const view=await start(t,{frameAt(){}})
  const {play,again}=Object.fromEntries(['play','again'].map(key=>[key,()=>view.press(key)]))
  play();view.turn();again();again();view.turn()
  assert.equal(view.frames.size,1)
  play()
  assert.equal(view.status(),'paused')
  // The picture it stops at comes once more (second-picture.mjs). Then nothing asks for a frame.
  view.turn();view.turn()
  assert.equal(view.frames.size,0)
  play();play();play()
  assert.equal(view.frames.size,1)
  view.audio.currentTime=19.99
  view.turn(.1)
  assert.equal(view.status(),'end')
  view.turn();view.turn()
  assert.equal(view.frames.size,0)
  assert.equal(view.audio.paused,true)
})

test('the cover keeps moving after a bad frame',async t=>{
  let count=0
  const view=await start(t,{frameAt(){if(++count===3)throw Error('no cover')}},{poster:true})
  for(let i=0;i<30;i++)assert.equal(view.turn(.04).ran,1)
  assert.ok(count>20)
})

// A finger on the picture, `at` a share of its width.
const touch=(view,at)=>{
  view.canvas.dispatchEvent(Object.assign(new Event('pointerdown'),{pointerType:'touch'}))
  const click=Object.assign(new Event('click'),{clientX:640*at})
  Object.defineProperty(click,'timeStamp',{value:performance.now()})
  view.canvas.dispatchEvent(click)
}
const quick=async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const drawn=[],view=await start(t,{frameAt(time){drawn.push(time)}})
  const go=seconds=>{for(let i=0;i<Math.round(seconds*60);i++){view.turn();t.mock.timers.tick(1000/60)}}
  return {view,drawn,go}
}

test('two taps on a side jump while the film plays, without a pause, and the sound fades out and in',async t=>{
  const {view,drawn,go}=await quick(t)
  view.press('play');go(1)
  const before=drawn.at(-1)
  touch(view,.9);const count=drawn.length
  go(.2)
  assert.equal(drawn.length,count,'the picture goes on after the first tap')
  assert.equal(view.audio.volume,0);assert.equal(view.audio.paused,false);assert.equal(view.status(),'playing')
  touch(view,.9)
  assert.ok(Math.abs(view.audio.currentTime-before-10)<1e-9);assert.equal(view.status(),'playing')
  go(.5)
  assert.equal(view.audio.volume,1);assert.ok(Math.abs(drawn.at(-1)-view.audio.currentTime)<1e-9)
  assert.ok(drawn.at(-1)>before+10.4)
  assert.equal(view.frames.size,1)
})
test('one tap on a side is a pause where the picture stopped, and Play brings the sound back in full',async t=>{
  const {view,drawn,go}=await quick(t)
  view.press('play');go(1)
  const before=drawn.at(-1)
  touch(view,.1);go(.25);assert.equal(view.status(),'playing')
  go(.1);assert.equal(view.status(),'paused');assert.equal(view.audio.paused,true);assert.equal(drawn.at(-1),before)
  assert.equal(view.frames.size,0)
  touch(view,.5);assert.equal(view.audio.paused,false);assert.ok(Math.abs(view.audio.currentTime-before)<1e-9)
  go(.3);assert.equal(view.audio.volume,1)
  touch(view,.5);assert.equal(view.status(),'paused');assert.equal(view.audio.paused,true)
})
test('a jump over the end stops there, and one back from the end plays on',async t=>{
  const {view,go}=await quick(t)
  view.press('play');go(.5)
  for(let i=0;i<3;i++){touch(view,.9);go(.1)}
  assert.equal(view.status(),'end');assert.equal(view.audio.paused,true);assert.equal(view.audio.currentTime,20)
  go(1)
  touch(view,.1);go(.1);assert.equal(view.status(),'end')
  touch(view,.1);assert.equal(view.status(),'playing');assert.ok(Math.abs(view.audio.currentTime-10)<1e-9)
  go(1);touch(view,.1);go(.1);touch(view,.1);go(.1);touch(view,.1)
  assert.ok(view.audio.currentTime<.05);assert.equal(view.status(),'playing')
})
test('a mouse and a screen reader keep the plain click',async t=>{
  const {view}=await quick(t)
  view.press('play')
  view.canvas.dispatchEvent(Object.assign(new Event('click'),{clientX:10}))
  assert.equal(view.status(),'paused')
  view.canvas.dispatchEvent(Object.assign(new Event('pointerdown'),{pointerType:'mouse'}))
  view.canvas.dispatchEvent(Object.assign(new Event('click'),{clientX:10}))
  assert.equal(view.status(),'playing')
  // A finger that was taken away for a scroll leaves nothing behind.
  const at=view.audio.currentTime
  view.canvas.dispatchEvent(Object.assign(new Event('pointerdown'),{pointerType:'touch'}))
  view.canvas.dispatchEvent(new Event('pointercancel'))
  for(const status of ['paused','playing']){
    view.canvas.dispatchEvent(Object.assign(new Event('click'),{clientX:10}))
    assert.equal(view.status(),status)
  }
  assert.equal(view.audio.currentTime,at)
})
test('Pause between the taps is a real pause: no jump and no waiting tap starts the film again',async t=>{
  const {view,go}=await quick(t),at=()=>view.audio.currentTime
  const stopped=what=>{assert.equal(view.status(),'paused',what);assert.equal(view.audio.paused,true,what)}
  // Neither the picture nor the fading sound asks for another frame.
  const still=what=>{stopped(what);assert.equal(view.frames.size,0,what)}
  // One tap on a side, then the button while it is still open what the tap was.
  view.press('play');go(1)
  touch(view,.9);go(.1);view.press('play');stopped('at once');go(.4);still('after the time for a second tap')
  // The same, and then the second tap after all.
  view.press('play');go(.5)
  const from=at()
  touch(view,.9);go(.1);view.press('play');go(.1);touch(view,.9)
  stopped('after the jump');assert.ok(Math.abs(at()-from-10)<.02);go(1);still('later')
  // Two taps, the button, and a third.
  touch(view,.1);go(.1);touch(view,.1);go(1);view.press('play');go(.5)
  touch(view,.1);go(.1);touch(view,.1);go(.2);assert.equal(view.status(),'playing')
  view.press('play');go(.2);touch(view,.1);stopped('with the third tap');go(1);still('later')
})
test('three taps back from the end play on',async t=>{
  const {view,go}=await quick(t)
  view.press('play');go(.5)
  for(let i=0;i<3;i++){touch(view,.9);go(.1)}
  assert.equal(view.status(),'end');go(1)
  for(let i=0;i<3;i++){touch(view,.1);go(.1)}
  assert.equal(view.status(),'playing');assert.equal(view.audio.paused,false)
})

test('An early press starts the film once it is ready, but not on a page that somebody has left since',async t=>{
  for(const [poster,ready] of [[true,'poster'],[false,'paused']])for(const hidden of [false,true])
    await t.test((poster?'cover':'link')+(hidden?', left':''),async t=>{
      const view=await start(t,{frameAt(){}},{poster,hidden,pressed:true})
      assert.equal(view.status()??'poster',hidden?ready:'playing');assert.equal(view.audio.paused,hidden)
      // The button said "Starting film". It invites again.
      assert.equal(view.label(),'Play')
      if(!hidden)return
      view.press(poster?'start':'play');assert.equal(view.status(),'playing');assert.equal(view.audio.paused,false)
    })
})
