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
