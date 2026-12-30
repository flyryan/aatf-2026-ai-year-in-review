import test from 'node:test'
import assert from 'node:assert/strict'

// Light and shade may come quickly, but never from one picture to the next. This context notes
// every filled gradient with its colours and how strongly it's drawn.
let fills=[]
const pen=(width=1920,height=1080)=>{
  let alpha=1;const kept=[],gradient=()=>({stops:[],addColorStop(_,color){this.stops.push(color)}})
  const own={canvas:{width,height},save(){kept.push(alpha)},restore(){alpha=kept.pop()??1},
    createLinearGradient:gradient,createRadialGradient:gradient,
    fill(){if(own.fillStyle?.stops)fills.push({stops:own.fillStyle.stops,alpha})},
    fillRect(...box){if(own.fillStyle?.stops)fills.push({stops:own.fillStyle.stops,alpha,box})},
    get globalAlpha(){return alpha},set globalAlpha(v){alpha=v}}
  return new Proxy(own,{get:(o,k)=>k in o?o[k]:()=>({width:1}),set:(o,k,v)=>{o[k]=v;return true}})
}
globalThis.document={createElement(){const el={width:1,height:1},c=pen();el.getContext=()=>c;return el}}
globalThis.Path2D=class{constructor(){return new Proxy(this,{get:()=>()=>{}})}}
const {roll}=await import('../src/april/roll.ts')
const {backdrop}=await import('../src/february/desk.ts')
const {drawNight}=await import('../src/march/night.ts')
const {volume}=await import('../src/may/folio.ts')
const {yard,noseAt}=await import('../src/june/yard.ts')
const {studyRoom}=await import('../src/may/study.ts')
const {yardCues:cues}=await import('../src/june/timing.ts')
const drawn=make=>{fills=[];make();return fills}
const rgba=color=>color.slice(1).match(/../g).map(v=>parseInt(v,16))

test('the haze in the yard goes from hour to hour without a jump, and the headlamp keeps its beam',()=>{
  const art=new Proxy({},{get:(_,name)=>({name,width:1062,height:887})})
  for(const [w,h] of [[1920,1080],[1376,970],[390,844]]){
    let was
    for(let t=cues.from;t<cues.last;t+=1/60){
      const all=drawn(()=>yard(pen(w,h),w,h,t,false,art)),haze=all.filter(f=>f.box?.[3]===390)
      assert.equal(haze.length,1)
      const now=rgba(haze[0].stops[1])
      if(was)now.forEach((v,i)=>assert.ok(Math.abs(v-was[i])<=4,w+' at '+t.toFixed(2)+': '+was+' > '+now))
      was=now
      assert.equal(all.filter(f=>f.stops[0]==='#ffe7a4a0').length,4,w+' at '+t.toFixed(2))
    }
  }
})
test('the windows of the coaches stay lit when the engine has passed the lens',()=>{
  const art=new Proxy({},{get:(_,name)=>({name,width:1062,height:887})})
  for(const [w,h] of [[1920,1080],[1376,970],[390,844]]){
    let was,open=0
    for(let t=cues.lamp;t<cues.to;t+=1/60){
      const c=pen(w,h),now=drawn(()=>yard(c,w,h,t,false,art)).filter(f=>f.stops[0]==='#ffcf6a8c').length
      if(was!==undefined)assert.ok(was-now<3,w+' at '+t.toFixed(2)+': '+was+' > '+now)
      was=now
      if(noseAt(t)<2.5)open++
    }
    assert.ok(was>8&&open>9)
  }
})
test('the shadow under the list of fixes grows with the first fold',()=>{
  let was=0,most=0
  for(let t=0;t<6;t+=1/60){
    const shade=drawn(()=>roll(pen(),t)).find(f=>f.stops[0]==='#281109f0')?.alpha??0
    assert.ok(Math.abs(shade-was)<.2,t.toFixed(2)+': '+was+' > '+shade)
    was=shade;most=Math.max(most,shade)
  }
  assert.equal(most,1)
})
test('the shade under the ceiling comes with the distance the camera has gone past it',()=>{
  let was=0
  for(let top=5;top>-80;top-=.5){
    const v={left:0,top,scale:1,phone:false,aspect:1.6,width:1000,height:562}
    const shade=drawn(()=>backdrop(pen(),v,{width:2000,height:1125})).find(f=>f.stops[0]==='#091723')?.alpha??0
    assert.ok(shade-was<.03,top+': '+was+' > '+shade);was=shade
  }
  assert.equal(was,1)
})
test('the shade at the sides of his study comes with the distance the camera has gone past them',()=>{
  const im={naturalWidth:2000,naturalHeight:2000}
  for(const side of [-1,1]){
    let was=0
    for(let past=-5;past<60;past+=.5){
      const left=side<0?-past:100+past,width=900
      const shade=drawn(()=>studyRoom(pen(),im,{w:1920,h:1080,width,left,top:0})).filter(f=>f.stops[0]==='#08192900')
      assert.ok(shade.length<2)
      const now=shade[0]?.alpha??0
      assert.ok(now>=was&&now-was<.03,past+': '+was+' > '+now);was=now
    }
    assert.equal(was,1)
  }
})
test('the shade at the top of the evening window comes and goes with the camera',()=>{
  const any=new Proxy({},{get:(_,k)=>k===Symbol.toPrimitive?()=>0:{width:1000,height:1000}}),im={width:1000,height:1000}
  let most=0
  for(const [w,h] of [[1376,970],[970,1322],[390,844],[1920,1080]]){
    let was
    for(let t=0;t<9;t+=1/60){
      const shade=drawn(()=>drawNight(pen(w,h),w,h,t,false,any,im,im,im)).find(f=>f.stops[0]==='#0a1a2a')?.alpha??0
      if(was!==undefined)assert.ok(Math.abs(shade-was)<.15,w+' at '+t.toFixed(2)+': '+was+' > '+shade)
      was=shade;most=Math.max(most,shade)
    }
  }
  assert.ok(most>.5)
})
test('the turning section throws its shadow softly onto the page beside the hinge',()=>{
  let was=0
  for(let t=9;t<11;t+=1/60){
    const shade=drawn(()=>volume(pen(),{width:1000,height:1000},t,9,9,8)).find(f=>f.stops[0]==='#36150f9f')?.alpha??0
    assert.ok(Math.abs(shade-was)<.35,t.toFixed(2)+': '+was+' > '+shade);was=shade
  }
  assert.equal(was,1)
})
test('the shade under a painted room comes with the frame that crosses its edge',async()=>{
  const {plate}=await import('../src/march/camera.ts'),{surround}=await import('../src/june/camera.ts'),im={width:1000,height:562}
  const over=(draw,first)=>{
    let was=0,most=0
    for(let low=480;low<640;low+=.1){
      const f={w:1000,h:500,width:1000,left:0,top:low-500}
      const shade=drawn(()=>draw(f)).find(x=>x.stops[0]===first)?.alpha??0
      assert.ok(Math.abs(shade-was)<.05,low+': '+was+' > '+shade);was=shade;most=Math.max(most,shade)
      // The plain strip under the plate is never seen without its shade.
      if(low>562.5&&first==='#15121c00')assert.equal(shade,1)
    }
    assert.equal(most,1)
  }
  over(f=>plate(pen(),im,f),'#180e1400')
  over(f=>surround(pen(),im,f,0,0,1000,562.5),'#15121c00')
})
test('the butterfly takes the dark of the plant along and has lost it before the next room is seen',async()=>{
  const {leaving,dispatch}=await import('../src/may/dispatch.ts'),{may}=await import('../src/may/timing.ts'),{roomEnters}=await import('../src/may/recovery.ts')
  const any=new Proxy({},{get:(_,k)=>k===Symbol.toPrimitive?()=>0:{width:1000,height:1000}}),dark=[]
  // Only the dark over the whole picture counts here.
  const note=()=>{const c=pen(1920,1080);return new Proxy(c,{get:(o,k)=>k==='fillRect'?(...b)=>{const m=/^rgba\(6,21,39,(.+)\)$/.exec(o.fillStyle);if(m)dark.push(+m[1]);o.fillRect(...b)}:o[k],set:(o,k,v)=>{o[k]=v;return true}})}
  const age=roomEnters-may.wire
  dispatch(note(),1920,1080,age,false,any,true);const all=dark.pop();assert.ok(all>.2)
  for(let share=1;share>=0;share-=.1){
    dark.length=0;leaving(note(),1920,1080,age,any,share)()
    assert.ok(Math.abs(1-dark.reduce((v,k)=>v*(1-k),1)-all)<1e-9,share+': '+dark)
  }
  dark.length=0;leaving(note(),1920,1080,age,any,0);assert.equal(dark.length,1)
})
