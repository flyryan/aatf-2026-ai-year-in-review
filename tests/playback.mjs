import test from 'node:test'
import assert from 'node:assert/strict'

// The player only needs a page to hold its controls. Every element here
// accepts what the player does to it, and the clock moves when we say so.
function page(t,{poster=false}={}){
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
  }
  const get=key=>elements.get(key)??elements.set(key,new Node()).get(key)
  class Track extends Node{
    paused=true
    ended=false
    seeking=false
    error=null
    readyState=4
    currentTime=0
    async play(){this.paused=false}
    pause(){this.paused=true}
  }
  const audio=new Track()
  const page=Object.assign(new Node(),{
    body:new Node(),hidden:false,fullscreenEnabled:false,activeElement:null,
    getElementById:get,createElement:()=>new Node(),
    querySelector:key=>key==='.invitation'?get(key):null,querySelectorAll:()=>[]
  })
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
  return {audio,frames,logged,canvas:get('screen'),press:key=>get(key).onclick(),status:()=>page.body.dataset.state,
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
  assert.equal(view.frames.size,0)
  play();play();play()
  assert.equal(view.frames.size,1)
  view.audio.currentTime=19.99
  view.turn(.1)
  assert.equal(view.status(),'end')
  assert.equal(view.frames.size,0)
  assert.equal(view.audio.paused,true)
})

test('the cover keeps moving after a bad frame',async t=>{
  let count=0
  const view=await start(t,{frameAt(){if(++count===3)throw Error('no cover')}},{poster:true})
  for(let i=0;i<30;i++)assert.equal(view.turn(.04).ran,1)
  assert.ok(count>20)
})
