import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

// The station `pool`, built and played without a graphics card. Everything it
// asks the card to draw is written down instead.
const plan=readFileSync(new URL('../public/ending/pool/plan.bin',import.meta.url))
let ink=0
const stroke=(name,args)=>{for(const x of [name,...args])for(const c of typeof x==='number'?x.toFixed(3):typeof x==='string'?x:'')ink=Math.imul(ink^c.charCodeAt(0),16777619)}
const canvas=()=>{
  const c={width:300,height:150,texts:[],addEventListener(){}},pen=new Proxy({canvas:c,fillText(text){c.texts.push(text)},measureText:s=>({width:s.length*50}),
    getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})},
  {get:(o,k)=>k in o?o[k]:(...a)=>{stroke(k,a);return{addColorStop(...a){stroke('stop',a)}}},set:(o,k,v)=>{stroke(k,[v]);o[k]=v;return true}})
  c.getContext=()=>pen
  return c
}
Object.assign(globalThis,{window:globalThis,location:{href:'http://film/',search:''},innerWidth:1280,innerHeight:720,
  Path2D:class{ellipse(){} moveTo(){} lineTo(){} bezierCurveTo(){} quadraticCurveTo(){} closePath(){} arc(){} rect(){} addPath(){}},
  createImageBitmap:async()=>({close(){}}),document:{baseURI:'http://film/',createElement:canvas,querySelector:()=>null,fonts:{load:async()=>[]}},
  Image:class{naturalWidth=64;naturalHeight=32;width=64;height=32;decode(){return Promise.resolve()}},
  fetch:async()=>({ok:true,blob:async()=>({}),arrayBuffer:async()=>plan.buffer.slice(plan.byteOffset,plan.byteOffset+plan.byteLength)})})
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
test.after(()=>server.close())
const load=p=>server.ssrLoadModule(p)
const T=await load('three'),{air}=await load('/src/ending/world/air.ts'),{make}=await load('/src/ending/pool/index.ts')
const {beats,filmTime}=await load('/src/ending/pool/clock.ts'),{surfaceTime,ascent,project}=await load('/src/september/ascent.ts'),{box,him}=await load('/src/ending/pool/figure.ts'),{rig}=await load('/src/september/pose.ts')

const names=new Map(),name=t=>{if(!names.has(t))names.set(t,names.size);return 'texture '+names.get(t)}
const value=v=>v?.isTexture?name(v):v?.isColor?v.toArray():v?.toArray?v.toArray():ArrayBuffer.isView(v)?[...v]:Array.isArray(v)?v.map(value):v&&typeof v==='object'?null:v
const round=v=>JSON.stringify(v,(_,x)=>typeof x==='number'?Math.round(x*1e4)/1e4+0:x)
function drawn(scene){
  const all=[]
  const walk=o=>{
    if(!o.visible)return
    if(o.material)all.push([o.matrixWorld.toArray(),Object.fromEntries(Object.entries(o.material.uniforms??{}).map(([k,u])=>[k,value(u.value)])),o.geometry.drawRange,o.geometry.instanceCount??null,
      // Only what is drawn of it: posts by number, the rail by its length.
      Object.entries(o.geometry.attributes).filter(([k])=>['which','stand','turn','at','side'].includes(k)).map(([k,a])=>[...a.array].slice(0,k==='which'?2*o.geometry.instanceCount:
        a.itemSize*(a.isInstancedBufferAttribute?o.geometry.instanceCount:o.geometry.drawRange.count/3+2)))])
    o.children.forEach(walk)
  }
  walk(scene)
  return all
}
let seen=[]
function kit(){
  const nothing=new Proxy({},{get:()=>()=>0})
  let target=null
  const clear=new T.Color(0x081929)
  const renderer={autoClear:true,domElement:{width:1753,height:1315},state:{bindTexture(){}},properties:{get:()=>({})},getContext:()=>nothing,capabilities:{getMaxAnisotropy:()=>8},
    info:{programs:[]},initRenderTarget(){},initTexture(){},compile(){},clearDepth(){seen.push(['depth'])},
    getClearColor:c=>c.copy(clear),getClearAlpha:()=>1,setClearColor(c){clear.set(c)},
    getRenderTarget:()=>target,setRenderTarget(t){target=t},
    render(scene,camera){scene.updateMatrixWorld(true);seen.push([target?name(target.texture)+' '+target.scissorTest+' '+target.scissor.toArray():'screen',camera.projectionMatrix.toArray(),camera.matrixWorld.toArray(),renderer.autoClear,...drawn(scene)])}}
  function* send(){
    const t=new T.DataTexture(new Uint8Array(4),1,1);made.push(t)
    let cut=false,asked=0,sent=false;setTimeout(()=>{cut=true})
    try{
      while(!cut){assert.ok(asked++<9,'waits for a picture without a pause');yield 'wait'}
      sent=true;return t
    }finally{if(!sent)t.dispose()}
  }
  const world=air();world.size.value.set(1753,1315)
  return {renderer,camera:new T.PerspectiveCamera(),air:world,lights:{uniforms:{},spark(){},add:()=>()=>{},pane(){}},mirror:{picture:null,depth:null,from:new T.Matrix4(),wanted:false},
    send,texture:send,picture:async()=>new Image}
}
const made=[],lasts=32,shapes=[[1753,1315],[1920,1080],[603,1311],[1032,1376]]
async function build(){
  const s=make(kit())
  for(const step of s.prepare())if(step==='wait')await new Promise(go=>setTimeout(go,1))
  return s
}
const frame=(t,[w,h],low=false)=>({t,lasts,time:48+t,w,h,phone:w<h,low})
// Everything that decides how a picture looks: what goes to the card, in which
// order, and what the brush did.
function picture(s,t,size){
  seen=[];ink=0
  s.update(frame(t,size));s.group.updateMatrixWorld(true)
  return round([seen,drawn(s.group),t>=beats.under?ink:0,Object.values(s.view(frame(t,size)))])
}
function same(a,b,when){
  if(a===b)return
  let i=0;while(a[i]===b[i])i++
  assert.fail(`${when}: jumped …${a.slice(Math.max(0,i-160),i+60)}… played …${b.slice(Math.max(0,i-10),i+60)}…`)
}
const stops=[-1,.3,2.4,4.2,5.6,8.8,10.4,11.9,12.5,13.1,14.2,15.3,16.2,16.95,17.45,18.3,19.2,20.4,21.2,21.8,22.6,23.5,24.1,25.1,25.9,27.2,28.4,29.3,30.4,31.7]

test('a jump draws the same picture as playing there',async()=>{
  for(const size of [shapes[0],shapes[2]]){
    const s=await build(),played=new Map()
    for(let k=-10,i=0;i<stops.length;k++){const t=k/8;if(t>=stops[i])played.set(stops[i],picture(s,stops[i++],size));else s.update(frame(t,size))}
    // There and back, in another order.
    for(const t of [...stops].sort((a,b)=>Math.sin(a*91)-Math.sin(b*91)))same(picture(s,t,size),played.get(t),`${size} at ${t}`)
    // Turned round in between.
    for(const t of [2.4,8.8,16.2,21.2,24.1,30.4]){s.update(frame(t-.4,shapes[1]));same(picture(s,t,size),played.get(t),`${size} at ${t} after another shape`)}
    s.dispose()
  }
})
test('whoever jumps right after the start sees the finished walls',async()=>{
  for(const t of [20.6,21.2,21.9]){
    const s=await build();picture(s,t,shapes[1])
    const heights=JSON.stringify(seen).match(/"(clayAt|filmAt)":-?[\d.e+]+/g)
    assert.ok(heights?.length>=2&&heights.every(x=>+x.split(':')[1]<=-30),t+': '+heights)
    s.dispose()
  }
})
test('one short text or one long one at a time, and long enough to be read',async()=>{
  const s=await build()
  for(const size of shapes){
    const phone=size[0]<size[1]?1:0
    const reading=(test,from,to,most)=>{let first=null,last=null;for(let t=from;t<to;t+=.05){s.update(frame(t,size));if(test()){first??=t;last=t}}
      assert.ok(first!==null&&last-first>=most,`${size}: read for ${(last-first).toFixed(2)} s`);return [first,last]}
    // How much of it can be seen now: 1 is whole and bright.
    const shown=l=>{let a=0;l.root.traverseVisible(o=>{const u=o.material?.uniforms;if(u?.show)a=Math.max(a,u.show.value*Math.min(1,u.bright.value));if(u?.upto)a=Math.max(a,u.upto.value*(1-u.gone.value))});return a}
    const [,gone]=reading(()=>shown(s.shots[phone])>.95,-1,5,2.9)
    const [whole,left]=reading(()=>shown(s.notes[phone])>=.999,5,13,2.6)
    assert.ok(gone<beats.note-1.5&&whole<9,'the note is whole at '+whole)
    assert.ok(left>whole+2.6)
    reading(()=>shown(s.labels.blender)>.95,13,18,phone?2.9:3.1)
    // The other shape's version of the same words is never there as well.
    for(let t=-1;t<13;t+=.2){s.update(frame(t,size));assert.ok(!s.notes[1-phone].root.visible);assert.ok(!s.shots[1-phone].root.visible)}
  }
  s.dispose()
})
test('the clock tells only the time, and changes once for each moment',async()=>{
  const s=await build(),glyphs='0123456789:, APMDecmbr+.×Janury'
  for(const size of shapes){
    const at=[];let last=''
    for(let t=-1;t<lasts;t+=1/30){
      s.update(frame(t,size))
      const c=s.clock.root;let text=''
      c.traverseVisible(o=>{const a=o.geometry?.getAttribute?.('which');if(a&&o.material.uniforms.show.value>.02)text=[...Array(o.geometry.instanceCount)].map((_,i)=>glyphs[a.getX(i)]).join('')})
      if(text&&text!==last){at.push(text);last=text}
    }
    assert.deepEqual(at,['2:11 AM','2:17 AM','2:32 AM','2:49 AM'])
  }
  s.dispose()
})
test('the line of the water passes his hair, his eyes and his feet in every shape',()=>{
  for(const [w,h] of shapes){
    const line=t=>.5+3.6*(filmTime(t,w/h)-surfaceTime),eye=ascent(w,h,filmTime(24.1,w/h)),{x,y,z}=eye.paw,high=k=>project(eye,x,y*k,z).y/h
    assert.ok(line(23.5)<high(2.2),`${w}x${h} hair`);assert.ok(Math.abs(line(24.15)-high(1.7))<.04,`${w}x${h} eyes`);assert.ok(line(24.8)>high(0),`${w}x${h} feet`)
    for(let t=22.4;t<25.3;t+=.05)assert.ok(filmTime(t+.05,w/h)>filmTime(t,w/h),`${w}x${h}: back at ${t}`)
  }
})
test('his sheet has room for him at every moment, and the railing stays whole',async()=>{
  const s=await build(),{figure,rail,film}=s.flight,of=m=>m.geometry.attributes
  for(const size of shapes)for(let t=22.63;t<31.6;t+=.037){
    s.update(frame(t,size))
    const [w,h]=size,eye=ascent(w,h,filmTime(t,w/h)),b=box(eye,rig(eye),him),body=figure.meshes[0]
    if(body.visible){
      const {z,w:high}=body.material.uniforms.to.value,sheet=body.material.uniforms.figure.value.image
      assert.ok(z===b[2]&&high===b[3]&&sheet.width>=b[2]&&sheet.height>=b[3],`${size} at ${t.toFixed(2)}: ${z}x${high} of ${b[2]}x${b[3]}`)
    }
    for(const m of rail.meshes)for(const [k,a] of Object.entries(of(m)))assert.ok(a.array.every(Number.isFinite),`${size} at ${t.toFixed(2)}: ${k}`)
  }
  s.dispose()
})
test('nothing stays on the graphics card',async()=>{
  made.length=0
  const s=await build(),held=new Map(),gone=new Set(),{flight}=s
  const add=(x,what)=>{if(x?.addEventListener&&!held.has(x)&&!gone.has(x)){held.set(x,what);x.addEventListener('dispose',()=>{held.delete(x);gone.add(x)})}}
  const hold=()=>{
    for(const root of [s.group,flight.world,flight.filmScene,flight.crossScene,flight.library.views[1][0]])root.traverse(o=>{
      if(!o.material)return
      add(o.geometry,'geometry');add(o.material,'material')
      for(const [k,u] of Object.entries(o.material.uniforms??{}))for(const v of [u.value].flat())if(v?.isTexture&&!v.isRenderTargetTexture)add(v,'texture '+k)
    })
    for(const t of made)add(t,'texture sent')
    for(const t of [flight.main,flight.back,s.full])add(t,'target')
    for(const m of flight.figure.maps)add(m,'sheet')
  }
  for(const size of [...shapes,shapes[0]])for(let t=-1;t<lasts;t+=1.7){s.update(frame(t,size));hold()}
  assert.ok(held.size>40)
  s.dispose()
  assert.deepEqual([...held.values()],[]);assert.equal(s.group.children.length,0)
})
test('his paintings are unpacked before he appears, one use a picture, and given back',async()=>{
  const s=await build(),before=globalThis.createImageBitmap,open=new Set(),size=shapes[0],{flight}=s
  globalThis.createImageBitmap=async()=>{const b={width:64,height:32,close(){open.delete(b)}};open.add(b);return b}
  try{
    const play=async(from,to)=>{for(let t=from;t<to;t+=.05){const was=flight.warmed;s.update(frame(t,size));assert.ok(flight.warmed-was<=1,'one a picture');await new Promise(go=>setTimeout(go,0))}}
    await play(13,17.4);assert.equal(open.size,4);assert.equal(flight.warmed,6)
    await play(31,31.8);assert.equal(open.size,0)
    await play(16,17);assert.equal(open.size,4);s.update(frame(5,size));assert.equal(open.size,0)
    await play(16,17);s.dispose();assert.equal(open.size,0)
  }finally{globalThis.createImageBitmap=before}
})
test('whoever jumps on while it is being built gets everything back',async()=>{
  const whole=make(kit());let all=0
  for(const step of whole.prepare())if(step==='wait')await new Promise(go=>setTimeout(go,1));else all++
  whole.dispose();assert.ok(all>40)
  for(let stop=1;stop<all;stop+=stop>all-40?1:5){
    made.length=0
    const s=make(kit()),steps=s.prepare(),held=new Set()
    for(let i=0;i<stop;){
      const n=steps.next(),before=made.length
      for(const t of made.slice(0,before))if(!t.watched){t.watched=true;held.add(t);t.addEventListener('dispose',()=>held.delete(t))}
      if(n.done)break
      if(n.value==='wait')await new Promise(go=>setTimeout(go,1));else i++
    }
    steps.return();s.dispose()
    assert.equal(held.size,0,`stopped after ${stop} steps, ${held.size} are left`)
  }
})
test('what is read aloud and the pictures without motion follow the same times',async()=>{
  const s=await build()
  for(const list of [s.says.map(x=>x[0]),s.stills.map(x=>x[0])])list.forEach((t,i)=>assert.ok(t<lasts&&(i===0||t>list[i-1]),'at '+t))
  s.stills.forEach(([from,shows],i)=>{const to=s.stills[i+1]?.[0]??lasts;assert.ok(shows>=from-1e-6&&shows<=to+.51,'still '+from+' shows '+shows)})
  assert.ok(!s.says.some(([,x])=>/December/.test(x)),'only the time')
  s.dispose()
})
test('the calmer light finds its places in the water of the film, and stays off there',async()=>{
  const film=readFileSync(new URL('../src/september/portal.ts',import.meta.url),'utf8')
  assert.match(film,/^const calm=false$/m)
  const {calmer}=await import('../src/september/calm.ts')
  assert.throws(()=>calmer('',''),/calm: /)
  const s=await build(),seen=new Set()
  s.scene?.traverse?.(o=>{if(o.material?.vertexShader?.includes('varying vec2 polar'))seen.add(o.material)})
  for(const world of s.flight.library.views[0])world.traverse(o=>{if(o.material?.vertexShader?.includes('varying vec2 polar'))seen.add(o.material)})
  assert.ok(seen.size>0)
  for(const m of seen)assert.ok(m.vertexShader.includes('shaftward')&&m.fragmentShader.includes('float race='))
  // The width of a line never follows from a slope alone: that is nothing on a crest, and leaves dark dots.
  for(const m of seen)assert.match(m.fragmentShader,/max\(fwidth\(fine\+\.107\*crest\),0\.2000\*length\(pace\)\)/)
  s.dispose()
})
