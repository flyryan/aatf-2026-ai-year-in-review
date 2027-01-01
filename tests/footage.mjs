import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Footage} from '../src/overture/footage.ts'

test('A video insert follows the soundtrack, handles pauses and exports exact frames',async t=>{
  let requests=0
  const v=Object.assign(new EventTarget(),{
    readyState:2,currentTime:0,paused:true,
    play(){this.paused=false;return Promise.resolve()},
    pause(){this.paused=true}
  })
  globalThis.document={createElement(tag){
    assert.equal(tag,'video')
    requests++
    return v
  }}
  globalThis.window={setTimeout}
  t.after(()=>{delete globalThis.window;delete globalThis.document})
  const clip=new Footage('film/clip.mp4',25,218)
  assert.equal(requests,0)
  const loaded=clip.prepare()
  assert.equal(clip.prepare(),loaded)
  v.dispatchEvent(new Event('loadeddata'))
  await loaded
  assert.equal(requests,1)
  assert.ok(v.muted&&v.playsInline)
  assert.equal(clip.frame('poster',true),'poster')
  assert.equal(clip.frame('poster',false),v)
  clip.sync(-1,true,()=>{})
  assert.equal(v.paused,true)
  clip.sync(2.81,true,()=>{})
  assert.equal(v.paused,false)
  assert.equal(v.currentTime,2.82)
  clip.sync(2.87,true,()=>{})
  assert.equal(v.currentTime,2.82,'avoid continuous seeking during ordinary playback')
  clip.sync(7.44,false,()=>{})
  assert.equal(v.paused,true)
  assert.equal(v.currentTime,7.46)
  v.currentTime=clip.duration
  v.ended=true
  clip.sync(8.716,true,()=>{})
  assert.equal(v.paused,true,'do not restart an ended clip on WebKit')
  assert.equal(v.currentTime,clip.duration)
  v.ended=false
  v.currentTime=8.693
  clip.sync(8.69,true,()=>{})
  assert.equal(v.paused,true,'hold the last frame even after seeked')
  assert.equal(v.currentTime,8.693,'leave the already decoded last exposure alone')
  clip.sync(1.15,true,()=>{})
  assert.equal(v.paused,false,'a backward jump can still resume')
  for(const [time,frame] of [[8.87,217],[3.28,82],[0,0],[-.1,0]]){
    const done=clip.capture(time)
    await Promise.resolve()
    v.dispatchEvent(new Event('seeked'))
    await done
    assert.equal(v.currentTime,(frame+.5)/25)
  }
  v.error=new Error('media failure')
  assert.equal(clip.frame('poster',false),'poster')
  await assert.rejects(clip.capture(1),/Cannot decode/)
})

test('a phone refusing muted play keeps the last picture between manual decodes',async t=>{
  const v=Object.assign(new EventTarget(),{
    paused:true,readyState:2,currentTime:.02,videoWidth:960,videoHeight:960,
    play(){return Promise.reject(new DOMException('Low power','NotAllowedError'))}
  })
  const copies=[]
  const canvas={getContext:()=>({drawImage:video=>copies.push(video.currentTime)})}
  globalThis.document={createElement:tag=>tag==='video'?v:canvas}
  globalThis.window={setTimeout}
  t.after(()=>{delete globalThis.window;delete globalThis.document})
  const clip=new Footage('film/clip.mp4',25,218)
  const ready=clip.prepare()
  v.dispatchEvent(new Event('loadeddata'))
  await ready
  clip.sync(0,true,()=>{})
  await Promise.resolve()
  clip.sync(.04,true,()=>{})
  assert.deepEqual(copies,[.02])
  assert.equal(v.currentTime,.06)
  v.readyState=1
  assert.equal(clip.frame('poster',false),canvas)
  assert.equal(clip.frame('poster',true),'poster')
  v.readyState=2
  assert.equal(clip.frame('poster',false),v)
  clip.sync(4.35,false,()=>{})
  assert.deepEqual(copies,[.02,.06],'a paused scrub also preserves the last picture')
  v.readyState=1
  assert.equal(clip.frame('poster',false),canvas)
  clip.sync(12,true,()=>{})
  v.readyState=1
  assert.equal(clip.frame('poster',false),'poster')
})

test('a capture waits for the picture of its seek, and for a browser that reports none only briefly',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  let looks=[]
  const v=Object.assign(new EventTarget(),{
    readyState:2,currentTime:0,paused:true,pause(){},currentSrc:'film/clip.mp4',
    requestVideoFrameCallback(look){looks.push(look)}
  })
  // A browser calls each request once, for the picture it has just put up.
  const show=frame=>{const now=looks;looks=[];for(const look of now)look(0,{mediaTime:frame/25})}
  const pass=async()=>{for(let i=0;i<5;i++)await Promise.resolve()}
  const begin=async time=>{
    const it={state:'waiting'}
    it.done=clip.capture(time).then(()=>{it.state='done'},e=>{it.state=e.message})
    await pass()
    return it
  }
  globalThis.document={createElement:()=>v}
  globalThis.window={setTimeout:(...a)=>setTimeout(...a)}
  t.after(()=>{delete globalThis.window;delete globalThis.document})
  const clip=new Footage('film/clip.mp4',25,218),ready=clip.prepare()
  v.dispatchEvent(new Event('loadeddata'))
  await ready

  const late=await begin(3.28)
  assert.equal(v.currentTime,82.5/25)
  v.dispatchEvent(new Event('seeked'));await pass()
  assert.equal(late.state,'waiting','the seek alone is not enough')
  show(57);await pass()
  assert.equal(late.state,'waiting','nor is the picture of the seek before')
  show(82);await pass()
  assert.equal(late.state,'done','the right picture ends the wait at once')
  assert.equal(looks.length,0,'and nothing goes on looking')

  const early=await begin(4)
  show(100);await pass()
  assert.equal(early.state,'waiting','a picture does not stand in for the seek')
  v.dispatchEvent(new Event('seeked'));await pass()
  assert.equal(early.state,'done')

  const never=await begin(5)
  t.mock.timers.tick(4900)
  v.dispatchEvent(new Event('seeked'));await pass()
  assert.equal(never.state,'waiting')
  t.mock.timers.tick(999);await pass()
  assert.equal(never.state,'waiting','the five seconds were for the seek')
  t.mock.timers.tick(1);await pass()
  assert.equal(never.state,'done','no report is no failure')
  show(125)
  assert.equal(looks.length,0)

  const stuck=await begin(6)
  t.mock.timers.tick(4999);await pass()
  assert.equal(stuck.state,'waiting')
  t.mock.timers.tick(1);await pass()
  assert.match(stuck.state,/Cannot seek/)
  show(10)
  assert.equal(looks.length,0)
})

test('A video insert runs as fast as the sound',t=>{
  const v=Object.assign(new EventTarget(),{readyState:2,currentTime:0,playbackRate:1,paused:true,
    play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}})
  globalThis.document={createElement:()=>v}
  globalThis.window={setTimeout:()=>0}
  t.after(()=>{delete globalThis.window;delete globalThis.document})
  const clip=new Footage('film/clip.mp4',25,218);clip.prepare()
  clip.sync(1,true,()=>{},2);assert.equal(v.playbackRate,2)
  clip.sync(1.1,true,()=>{},.75);assert.equal(v.playbackRate,.75)
  clip.sync(1.2,true,()=>{});assert.equal(v.playbackRate,1)
})

test('A jump into the interview takes one seek at any speed',t=>{
  // A decoder that needs 50 ms for a seek and is as far then as it was asked to be.
  for(const rate of [.75,1,1.5,2]){
    let now=0,seeks=0,due=0,at=0
    const v=Object.assign(new EventTarget(),{readyState:4,seeking:false,playbackRate:1,paused:true,videoWidth:0,videoHeight:0,
      play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}})
    Object.defineProperty(v,'currentTime',{get:()=>at,set(x){at=x;seeks++;v.seeking=true;due=now+.05}})
    globalThis.document={createElement:()=>v};globalThis.window={setTimeout:()=>0}
    const clip=new Footage('film/clip.mp4',25,1360);clip.prepare()
    for(let i=0;i<180;i++){
      now=i/60
      if(v.seeking){if(now>=due)v.seeking=false}
      else if(!v.paused)at+=v.playbackRate/60
      clip.sync(20+now*rate,true,()=>{},rate)
    }
    assert.equal(seeks,1,'at '+rate+' times the speed')
  }
  t.after(()=>{delete globalThis.window;delete globalThis.document})
})

test('A clip that didn’t load is asked for again, at once when the connection is back',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  let loads=0
  const heard={},v=Object.assign(new EventTarget(),{readyState:0,currentTime:0,paused:true,error:null,
    play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},
    load(){loads++;this.error=null}})
  const fail=()=>{v.readyState=0;v.error=new Error('no connection');v.dispatchEvent(new Event('error'))}
  globalThis.document={createElement:()=>v};globalThis.window={setTimeout}
  globalThis.addEventListener=(name,f)=>{heard[name]=f}
  t.after(()=>{delete globalThis.window;delete globalThis.document;delete globalThis.addEventListener})
  const clip=new Footage('film/clip.mp4',25,218),ready=clip.prepare()
  fail();await ready
  assert.equal(clip.frame('poster',false),'poster','the film goes on with the still picture')
  t.mock.timers.tick(999);assert.equal(loads,0)
  t.mock.timers.tick(1);assert.equal(loads,1)
  // Each pause is twice as long as the one before, up to a minute.
  for(const wait of [2,4,8,16,32,60,60]){
    fail();const before=loads
    t.mock.timers.tick(wait*1000-1);assert.equal(loads,before);t.mock.timers.tick(1);assert.equal(loads,before+1,wait+' s')
  }
  fail();const before=loads
  heard.online();assert.equal(loads,before+1)
  t.mock.timers.tick(120_000);assert.equal(loads,before+1,'and not a second time')
  // It joins the score where that is now, also when the film stands still there.
  let drawn=0
  v.error=new Error('no connection');clip.sync(3,false,()=>drawn++);v.error=null
  v.readyState=4;v.dispatchEvent(new Event('loadeddata'));assert.equal(drawn,1)
  clip.sync(4,true,()=>{});assert.equal(v.currentTime,4.02);assert.equal(v.paused,false)
  assert.equal(clip.frame('poster',false),v)
  heard.online();assert.equal(loads,before+1,'a clip that is there is left alone')
})
