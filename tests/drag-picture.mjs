import test from 'node:test'
import assert from 'node:assert/strict'

test('the picture over the scrubber waits for the film, except under a finger',async t=>{
  const fetched=[]
  class Node extends EventTarget{
    style={setProperty(){}};classList={toggle(){}};textContent='';hidden=false;max='2309.6';valueAsNumber=900
    append(){}setAttribute(){}getContext(){return {drawImage(){},fillRect(){}}}
    getBoundingClientRect(){return {left:0,top:700,right:1000,bottom:730,width:1000,height:30}}
  }
  const rail=new Node(),bar=new Node()
  Object.assign(globalThis,{location:{search:''},
    // A picture of the film that never arrives.
    Image:class{complete=false;naturalWidth=0;decode(){return new Promise(()=>{})}},
    document:{getElementById:id=>id==='position'?rail:bar,createElement:()=>new Node(),querySelector:s=>s.includes('film-audio')?{content:'score.m4a'}:null,elementFromPoint:()=>rail},
    window:Object.assign(new Node(),{setInterval,setTimeout}),getComputedStyle:()=>({paddingLeft:'0',paddingRight:'0'}),
    fetch:async(url,{priority})=>{fetched.push(priority);return {ok:true,blob:async()=>({})}},createImageBitmap:async()=>({close(){}})
  })
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{vendor:''}})
  globalThis.HTMLImageElement=Image
  const {scene,prefetch,loadCels}=await import('../src/overture/stream.ts'),{peek}=await import('../src/overture/peek.ts')
  scene(10,Object.values(await loadCels('brand',['image'])));prefetch(0,48)
  peek()
  // Nothing goes on waiting after the test.
  t.after(()=>{globalThis.window.dispatchEvent(Object.assign(new Event('pointercancel'),{isPrimary:true}));rail.dispatchEvent(new Event('pointerleave'))})
  const tell=(type,x,buttons=1)=>rail.dispatchEvent(Object.assign(new Event(type),{clientX:x,clientY:715,pointerType:'touch',isPrimary:true,button:0,buttons})),rest=ms=>new Promise(go=>setTimeout(go,ms))
  rail.dispatchEvent(Object.assign(new Event('pointermove'),{clientX:300,clientY:715,pointerType:'mouse',isPrimary:true,buttons:0}))
  await rest(150);assert.deepEqual(fetched,[],'somebody only looks: the film goes first')
  tell('pointerdown',300);tell('pointermove',330)
  await rest(200);assert.deepEqual(fetched,['high'],'somebody drags: the film stands still')
  const up=Object.assign(new Event('pointerup'),{pointerType:'touch',isPrimary:true});globalThis.window.dispatchEvent(up)
  rail.valueAsNumber=2000
  rail.dispatchEvent(Object.assign(new Event('pointermove'),{clientX:860,clientY:715,pointerType:'mouse',isPrimary:true,buttons:0}))
  await rest(150);assert.equal(fetched.length,1,'and then it goes first again')
})
