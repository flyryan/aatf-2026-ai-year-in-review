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
  createImageBitmap:async()=>({close(){}}),document:{getElementById:()=>null,baseURI:'http://film/',createElement:canvas,querySelector:()=>null,fonts:{load:async()=>[]}},
  Image:class{naturalWidth=64;naturalHeight=32;width=64;height=32;decode(){return Promise.resolve()}},
  fetch:async()=>new Response(plan)})
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
test.after(()=>server.close())
const load=p=>server.ssrLoadModule(p)
const T=await load('three'),{air}=await load('/src/ending/world/air.ts'),{make}=await load('/src/ending/pool/index.ts'),{Surely}=await load('/src/ending/surely.ts')
const {beats,filmTime}=await load('/src/ending/pool/clock.ts'),{surfaceTime,project}=await load('/src/september/ascent.ts'),{ascent,aside,tail}=await load('/src/ending/pool/stand.ts'),{box,him}=await load('/src/ending/pool/figure.ts'),{rig}=await load('/src/september/pose.ts')
const {lasts:all}=await load('/src/ending/timing.ts'),{departure}=await load('/src/ending/swirl/view.ts'),whirl=await load('/src/ending/pool/whirl.ts')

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
    send,texture:send,picture:async()=>new Image,surely:new Surely()}
}
const made=[],lasts=all.pool,shapes=[[1753,1315],[1920,1080],[603,1311],[1032,1376]]
async function build(){
  const s=make(kit())
  for(const step of s.prepare())if(step==='wait')await new Promise(go=>setTimeout(go,1))
  return s
}
const frame=(t,[w,h],low=false)=>({t,lasts,time:168+t,w,h,phone:w<h,low})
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
const stops=[-1.5,-.6,.1,.8,1.4,1.9,2.4,3.1,5.6,7.2,8.7,9.3,9.9,11,12.1,13,13.75,14.25,15.1,16,17.2,18,18.6,19.4,20.3,20.9,21.9,22.7,24,25.2,25.9,26.4,27.2,28.5]

test('a jump draws the same picture as playing there',async()=>{
  for(const size of [shapes[0],shapes[2]]){
    const s=await build(),played=new Map()
    for(let k=-13,i=0;i<stops.length;k++){const t=k/8;if(t>=stops[i])played.set(stops[i],picture(s,stops[i++],size));else s.update(frame(t,size))}
    // There and back, in another order.
    for(const t of [...stops].sort((a,b)=>Math.sin(a*91)-Math.sin(b*91)))same(picture(s,t,size),played.get(t),`${size} at ${t}`)
    // Turned round in between.
    for(const t of [.8,5.6,13,18,20.9,26.4]){s.update(frame(t-.4,shapes[1]));same(picture(s,t,size),played.get(t),`${size} at ${t} after another shape`)}
    s.dispose()
  }
})
test('whoever jumps right after the start sees the finished walls',async()=>{
  for(const t of [17.4,18,18.7]){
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
    const [,gone]=reading(()=>shown(s.shot)>.95,-1.5,2.8,2.9)
    const [whole,left]=reading(()=>shown(s.notes[phone])>=.999,2,9.8,2.6)
    assert.ok(gone<beats.note&&whole<5.8,'the note is whole at '+whole)
    assert.ok(left>whole+2.6)
    reading(()=>shown(s.labels.blender)>.95,9.8,14.8,phone?2.9:3.1)
    // The other shape's version of the same words is never there as well.
    for(let t=-1.5;t<9.8;t+=.2){s.update(frame(t,size));assert.ok(!s.notes[1-phone].root.visible);assert.ok(!s.threads[1-phone].root.visible)}
  }
  s.dispose()
})
test('the clock tells date and time, and changes once for each moment',async()=>{
  const s=await build(),glyphs='0123456789:, APMDecmbr+.×Janury'
  for(const size of shapes){
    const at=[];let last=''
    for(let t=-1.5;t<lasts;t+=1/30){
      s.update(frame(t,size))
      const c=s.clock.root;let text=''
      c.traverseVisible(o=>{const a=o.geometry?.getAttribute?.('which');if(a&&o.material.uniforms.show.value>.02)text=[...Array(o.geometry.instanceCount)].map((_,i)=>glyphs[a.getX(i)]).join('')})
      if(text&&text!==last){at.push(text);last=text}
    }
    assert.deepEqual(at,['December 19, 2:17 AM','December 19, 2:32 AM','December 19, 2:49 AM'])
  }
  s.dispose()
})
test('the line of the water passes his hair, his eyes and his feet in every shape',()=>{
  for(const [w,h] of shapes){
    const line=t=>.5+3.6*(filmTime(t,w/h)-surfaceTime),eye=ascent(w,h,filmTime(20.9,w/h)),{x,y,z}=eye.paw,high=k=>project(eye,x,y*k,z).y/h
    assert.ok(line(20.3)<high(2.2),`${w}x${h} hair`);assert.ok(Math.abs(line(20.95)-high(1.7))<.04,`${w}x${h} eyes`);assert.ok(line(21.6)>high(0),`${w}x${h} feet`)
    for(let t=19.2;t<22.1;t+=.05)assert.ok(filmTime(t+.05,w/h)>filmTime(t,w/h),`${w}x${h}: back at ${t}`)
  }
})
test('his tail stays in the picture in every shape, and 16:9 is the picture of the film',async()=>{
  const {ascent:film}=await load('/src/september/ascent.ts')
  for(const [w,h] of [...shapes,[1280,800],[1180,820],[1024,768],[1000,1000],[768,1024],[390,844]])for(let t=21.6;t<beats.night+1;t+=.05){
    const eye=ascent(w,h,filmTime(t,w/h)),r=rig(eye),end=(r.origin.x+tail*r.size)/w
    assert.ok(end<.97,`${w}x${h} at ${t.toFixed(2)}: ${end.toFixed(3)}`)
    if(w/h>1.75){assert.equal(aside(w,h),0);assert.equal(eye.u,film(w,h,filmTime(t,w/h)).u)}
  }
})
test('the light is all gone before the black water comes over the edge of his pool',async()=>{
  const s=await build();let over=0
  for(const size of shapes)for(let t=beats.night;t<beats.still;t+=1/60){
    s.update(frame(t,size));if(s.u.sleep.value.x>1.001){over++;assert.equal(s.u.asleep.value,1,`${size} at ${t.toFixed(2)}`)}
  }
  assert.ok(over>60);s.dispose()
})
test('his sheet has room for him at every moment, and the railing stays whole',async()=>{
  const s=await build(),{figure,rail,film}=s.flight,of=m=>m.geometry.attributes
  for(const size of shapes)for(let t=19.43;t<beats.still;t+=.037){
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
    for(const root of [s.group,s.ember.root,flight.world,flight.filmScene,flight.crossScene,flight.library.views[1][0]])root.traverse(o=>{
      if(!o.material)return
      add(o.geometry,'geometry');add(o.material,'material')
      for(const [k,u] of Object.entries(o.material.uniforms??{}))for(const v of [u.value].flat())if(v?.isTexture&&!v.isRenderTargetTexture)add(v,'texture '+k)
    })
    for(const t of made)add(t,'texture sent')
    for(const t of [flight.main,flight.back,s.full])add(t,'target')
    for(const m of flight.figure.maps)add(m,'sheet')
  }
  for(const size of [...shapes,shapes[0]])for(let t=-1.5;t<lasts;t+=1.7){s.update(frame(t,size));hold()}
  assert.ok(held.size>40)
  s.dispose()
  assert.deepEqual([...held.values()],[]);assert.equal(s.group.children.length,0)
})
test('his paintings come over before he is seen, a little in every picture, and are given back',async()=>{
  const s=await build(),before=globalThis.createImageBitmap,open=new Set(),size=shapes[0],{flight}=s,{figure}=flight
  let cuts=0,uses=0,late=0,broken=false
  globalThis.createImageBitmap=async(from,x,y,width=64,height=from.src?.includes('coat')?2772:from.src?.includes('portrait')?2376:32)=>{
    if(broken&&x!==undefined)throw Error('no row')
    if(x!==undefined)cuts++
    const b={width,height,close(){open.delete(b)}}
    if(late)await new Promise(go=>setTimeout(go,late))
    open.add(b);return b
  }
  const paint=figure.paint;figure.paint=function(...a){uses++;return paint.apply(this,a)}
  const init=flight.r.initTexture;flight.r.initTexture=function(...a){uses++;return init?.apply(this,a)}
  const rest=()=>new Promise(go=>setTimeout(go,30))
  try{
    const play=async(from,to)=>{for(let t=from;t<to;t+=.04){cuts=uses=0;s.update(frame(t,size));assert.ok(cuts+uses<=1,`${cuts} rows and ${uses} uses at ${t.toFixed(2)}`);await new Promise(go=>setTimeout(go,0))}}
    // His tail and his paws whole, eleven rows of his coat and nine of his head.
    await play(9.8,14.6);assert.equal(open.size,22);assert.ok(flight.rehearsal.next().done)
    await play(27.8,28.6);assert.equal(open.size,0)
    await play(12.8,15.4);assert.equal(open.size,22);s.update(frame(1.8,size));assert.equal(open.size,0)
    // Somebody jumps on while a row is on its way.
    late=10;for(const to of [12.9,13.2,13.6]){await play(12.8,to);s.update(frame(1.8,size));await rest();assert.equal(open.size,0,`left at ${to}`)}
    late=0;broken=true;await play(12.8,15.4);assert.equal(open.size,2);broken=false;s.update(frame(1.8,size))
    await play(12.8,14);s.dispose();await rest();assert.equal(open.size,0)
  }finally{globalThis.createImageBitmap=before;delete flight.r.initTexture;if(init)flight.r.initTexture=init}
})
test('every angle of him is taken from its own row',async()=>{
  const {Rows}=await load('/src/ending/pool/rows.ts'),{coatSheet,portraitSheet}=await load('/src/september/pose.ts'),{viewAt}=await load('/src/september/turn.ts'),before=globalThis.createImageBitmap
  globalThis.createImageBitmap=async(from,x,y,w,h)=>({from,y:y??0,width:w??3000,height:h??from.tall,close(){this.gone=true}})
  try{
    for(const sheet of [coatSheet,portraitSheet]){
      const image=Object.assign(new Image(),{src:'x',tall:sheet.rows*sheet.tile}),drawn=[],c={drawImage(...a){drawn.push(a)}},rows=new Rows(),last=sheet.cols*sheet.rows-1
      rows.serve(c)
      const all=()=>{drawn.length=0;for(let i=0;i<=last;i++)viewAt(c,image,sheet,i/last,7,9);return drawn.map(([p,x,y,...at])=>[p===image?0:p.y,x,y,...at])}
      const plain=all();assert.ok(plain.every(a=>a[0]===0))
      const used=[];for(const _ of rows.cut(image,sheet.tile,r=>used.push(r)))await new Promise(go=>setTimeout(go,0))
      assert.equal(used.length,sheet.rows)
      const cut=all();assert.ok(drawn.every(a=>a[0]!==image))
      assert.deepEqual(cut.map(([from,x,y,...at])=>[x,from+y,...at]),plain.map(([,...a])=>a))
      rows.drop();assert.ok(used.every(r=>r.gone));all();assert.ok(drawn.every(a=>a[0]===image))
    }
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
test('it takes the whirl over from `swirl` as it is, and leaves still water for `films`',async()=>{
  const s=await build(),near=(a,b,what)=>a.forEach((x,i)=>assert.ok(Math.abs(x-b[i])<1e-6,what))
  for(const size of shapes){
    const [w,h]=size
    for(const t of [-1.4,-.5,0]){
      const mine=s.view(frame(t,size)),theirs=departure({t:all.swirl+t,w,h})
      near([...mine.position,...mine.target,mine.fov],[...theirs.position,...theirs.target,theirs.fov],`${size} at ${t}`)
    }
    // No jump and no jolt on the way down to the note.
    const at=t=>{const v=s.view(frame(t,size));return [...v.position,...v.target,v.fov/20]},gap=1/60
    for(let t=-.5;t<3.4;t+=gap){const [a,b,c]=[at(t-gap),at(t),at(t+gap)];b.forEach((x,i)=>assert.ok(Math.abs(a[i]-2*x+c[i])<.012,`${size} at ${t.toFixed(2)}: ${i}`))}
    for(const t of [beats.still,28.4]){
      s.update(frame(t,size));s.ember.root.visible=false
      assert.equal(drawn(s.group).length,0,`${size}: something is left at ${t}`);assert.equal(s.hall(frame(t,size)),1)
      assert.deepEqual(s.view(frame(t,size)),s.view(frame(beats.still,size)))
    }
  }
  // One spark is left, on the water first, and at the glass of the next picture in its second.
  const {water,arrives}=await load('/src/ending/films/place.ts'),{leads}=await load('/src/ending/path.ts'),{place,flight,rests}=await load('/src/ending/pool/ember.ts')
  for(const phone of [false,true]){
    const there=all.pool+arrives[phone?'tall':'wide'],size=phone?shapes[2]:shapes[1]
    assert.equal(place(26,phone).y,0);near(place(there,phone).toArray(),[water[0]+leads.pool[0],water[1],water[2]+leads.pool[1]],'at the glass')
    for(let t=26;t<there;t+=.05)assert.ok(place(t+.05,phone).distanceTo(place(t,phone))<.35,`${phone} jumps at ${t.toFixed(2)}`)
    const seen=t=>{s.update(frame(t,size));return s.ember.root.visible}
    assert.ok(!seen(24.9)&&seen(26.2)&&seen(there+.1)&&!seen(there+rests)&&there+rests<=all.pool+s.late+1e-9)
  }
  // The eye is where the lights' own axis meets the water, and the water is as deep as they are told.
  near(whirl.middle(-2),[0,3.1,-15.5],'before');near(whirl.middle(1),whirl.eye,'after')
  assert.ok(Math.abs((whirl.turned(.01)-whirl.turned(-.01))/.02-whirl.speed)<1e-9);assert.equal(whirl.turned(3),whirl.turned(9))
  s.dispose()
})
test('what is read aloud and the pictures without motion follow the same times',async()=>{
  const s=await build()
  for(const list of [s.says.map(x=>x[0]),s.stills.map(x=>x[0])])list.forEach((t,i)=>assert.ok(t<lasts&&(i===0||t>list[i-1]),'at '+t))
  s.stills.forEach(([from,shows],i)=>{const to=s.stills[i+1]?.[0]??lasts;assert.ok(shows>=from-1e-6&&shows<=to+.51,'still '+from+' shows '+shows)})
  const said=s.says.map(([,x])=>x).join(' ');assert.equal(said.match(/\d:\d\d [AP]M/g).length,4);assert.equal(said.match(/December 19, \d:\d\d AM/g).length,3)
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
  // An upright picture is mostly foam before the shaft begins, so that is calmer, too.
  for(const m of seen)assert.match(m.fragmentShader,/float white=foamy\*exp/)
  // The width of a line never follows from a slope alone: that is nothing on a crest, and leaves dark dots.
  for(const m of seen)assert.match(m.fragmentShader,/max\(fwidth\(fine\+\.107\*crest\),0\.2000\*length\(pace\)\)/)
  s.dispose()
})
// Its bow was a row of straight pieces once, with a corner at every one of eight points.
test('the red arrow is one smooth sweep, and only its head has corners',async()=>{
  const {arrow}=await load('/src/ending/pool/index.ts'),turns=arrow.slice(1,-1).map((p,i)=>{
    const [a,b]=[[p,arrow[i]],[arrow[i+2],p]].map(([to,from])=>Math.atan2(to[1]-from[1],to[0]-from[0]));return Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))
  })
  assert.equal(turns.filter(a=>a>.12).length,3);assert.ok(turns.slice(-3).every(a=>a>.8))
  // Start, tip and head are where they were: the study picture has 1280 by 720 dots.
  const at=([x,y])=>[Math.round((x/3.3+.5)*1280),Math.round((.5-y/1.856)*720)]
  assert.deepEqual([arrow[0],...arrow.slice(-4)].map(at),[[820,548],[446,606],[424,520],[446,606],[520,556]])
})
