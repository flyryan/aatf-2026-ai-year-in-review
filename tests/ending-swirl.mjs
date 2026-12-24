import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import sheet from '../art/ending/score/music-notes.json' with {type:'json'}

// The stations `swirl` and `music`, built and played without a graphics card.
const root=new URL('../',import.meta.url),lines=readFileSync(new URL('public/ending/music/lines.bin',root))
const canvas=()=>{
  const c={width:300,height:150,texts:[]},pen=new Proxy({canvas:c,fillText(text){c.texts.push(text)},measureText:s=>({width:s.length*50}),
    getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}})
  c.getContext=()=>pen
  return c
}
Object.assign(globalThis,{window:globalThis,innerWidth:1280,innerHeight:720,
  Path2D:class{ellipse(){} moveTo(){} lineTo(){} bezierCurveTo(){} quadraticCurveTo(){} closePath(){} arc(){} rect(){} addPath(){}},
  createImageBitmap:async()=>({close(){}}),document:{baseURI:'http://film/',createElement:canvas,querySelector:()=>null,fonts:{load:async()=>[]}},
  Image:class{naturalWidth=64;naturalHeight=32;decode(){return Promise.resolve()}},
  fetch:async()=>({arrayBuffer:async()=>lines.buffer.slice(lines.byteOffset,lines.byteOffset+lines.byteLength)})})
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
test.after(()=>server.close())
const load=p=>server.ssrLoadModule(p)
const T=await load('three'),{air}=await load('/src/ending/world/air.ts'),{openingFlow}=await load('/src/september/flow-map.ts'),{flowTable}=await load('/src/ending/year/swirl.ts')
const made=[]
const kit=()=>{
  const nothing=new Proxy({},{get:()=>()=>0})
  // The browser cuts the strips in its own time. Code that asks on and on
  // without letting it work would hang the page.
  function* send(from){
    const t=new T.DataTexture(new Uint8Array(4),1,1);t.userData.from=from;made.push(t)
    let cut=false,asked=0,sent=false;setTimeout(()=>{cut=true})
    try{
      while(!cut){assert.ok(asked++<9,'waits for a picture without a pause');yield 'wait'}
      sent=true;return t
    }finally{if(!sent)t.dispose()}
  }
  return {renderer:{initTexture(){},domElement:{width:1753,height:1315},state:{bindTexture(){}},properties:{get:()=>({})},getContext:()=>nothing,capabilities:{getMaxAnisotropy:()=>8}},camera:new T.PerspectiveCamera(),
    air:air(),lights:{uniforms:{},spark(){},add(){},pane(){}},mirror:{picture:null,depth:null,from:new T.Matrix4(),wanted:false},
    send,texture:send}
}
const lasts={swirl:25.6,music:28.8},shapes=[[1753,1315],[2560,1080],[603,1311],[1032,1376]]
async function build(id,k=kit()){
  const s=(await load(`/src/ending/${id}/index.ts`)).make(k)
  for(const step of s.prepare())if(step==='wait')await new Promise(go=>setTimeout(go,1))
  return s
}
const frame=(id,t,[w,h],low=false)=>({t,lasts:lasts[id],time:100+t,w,h,phone:w<h,low})
const value=v=>v?.isTexture?null:v?.toArray?v.toArray():ArrayBuffer.isView(v)?[...v]:Array.isArray(v)?v.map(value):v&&typeof v==='object'?null:v
// Everything that decides how a picture looks. The game's pixels count while
// they are seen: from the first one that lights up until the last is a line.
function state(s,t){
  s.group.updateMatrixWorld(true)
  const all=[]
  const walk=o=>{
    if(!o.visible)return
    if(o.material)all.push([o.matrixWorld.toArray(),Object.fromEntries(Object.entries(o.material.uniforms??{}).map(([k,u])=>[k,k==='pixels'&&t>=sheet.cues.first-.8&&t<=sheet.cues.second+1.1?[...u.value.image.data]:value(u.value)])),o.geometry.drawRange,o.geometry.instanceCount,
      Object.entries(o.geometry.attributes).filter(([k])=>k==='which').map(([,a])=>[...a.array].slice(0,2*o.geometry.instanceCount))])
    o.children.forEach(walk)
  }
  walk(s.group)
  return JSON.stringify(all,(_,v)=>typeof v==='number'?Math.round(v*1e5)/1e5+0:v)
}
// Where two states differ first, by name.
function same(a,b,when){
  if(a===b)return
  const [x,y]=[a,b].map(s=>JSON.parse(s));assert.equal(x.length,y.length,when+': other things are visible')
  const cut=v=>JSON.stringify(v).slice(0,90)
  x.forEach((m,i)=>{
    for(const k in m[1])assert.equal(cut(m[1][k])===cut(y[i][1][k])&&JSON.stringify(m[1][k])===JSON.stringify(y[i][1][k]),true,`${when}: ${k} is ${cut(m[1][k])}, played ${cut(y[i][1][k])}`)
    for(const k of [0,2,3,4])assert.deepEqual(m[k],y[i][k],when+': part '+i)
  })
}
const glyphs='0123456789:, APMDecmbr+.×Janury'
// The type that is lit now, read back from the meshes themselves.
function read(s){
  const all=[]
  s.group.traverseVisible(o=>{
    const u=o.material?.uniforms
    if(!u?.map?.value||!u.show||u.show.value*(u.bright?.value??1)<.5)return
    const which=o.geometry.getAttribute('which')
    if(which)all.push([...Array(o.geometry.instanceCount)].map((_,i)=>glyphs[which.getX(i)]).join(''))
    else{const c=u.map.value.userData.from??u.map.value.image;if(c?.texts?.length)all.push(c.texts.join(' '))}
  })
  return all
}

const {first,second,third}=sheet.cues
test('clock and captions change with the music that is really playing',async()=>{
  const s=await build('music'),heard=v=>sheet.notes.filter(n=>n.version===v).map(n=>n.t)
  // The score itself: each version plays between its own two switches.
  for(const [v,from,to] of [[1,first,second],[2,second,third],[3,third,lasts.music]])for(const t of heard(v))assert.ok(t>=from-.02&&t<to+.02,`version ${v} at ${t}`)
  const captions={1:'July’s first score, synthesized',2:'Recorded instruments, eight minutes later',3:'In the film'}
  for(const size of shapes){
    const at=t=>{s.update(frame('music',t,size));return read(s)}
    for(const [v,from,to] of [[1,first+.7,second-.3],[2,second+1.1,third-.35],[3,third+1.5,third+4.4]])for(let t=from;t<to;t+=.2){
      const all=at(t)
      for(const [n,text] of Object.entries(captions))assert.equal(all.includes(text),n==v,`${text} at ${t}`)
    }
    // And never a caption of a version that is not playing.
    for(let t=0;t<lasts.music;t+=.05){const all=at(t),now=t<first?0:t<second?1:t<third?2:3;for(const [n,text] of Object.entries(captions))if(n!=now)assert.ok(!all.includes(text),`${text} at ${t}`)}
    for(let t=first+.5;t<second-.01;t+=.1){const all=at(t);assert.ok(all.includes('12:51 PM')&&!all.includes('12:59 PM'),'12:51 PM at '+t)}
    for(let t=second+.001;t<third-.001;t+=.1){const all=at(t);assert.ok(all.includes('12:59 PM')&&!all.includes('12:51 PM'),'12:59 PM at '+t)}
    // Not one frame of the wrong time around a switch.
    assert.ok(at(second-1/240).includes('12:51 PM'));assert.ok(!at(third).some(x=>x.startsWith('12:')))
    for(let t=third;t<lasts.music;t+=.2)assert.ok(!at(t).some(x=>x.startsWith('12:')),'no clock at '+t)
  }
  s.dispose()
})
test('the windows are counted and the thirteen minutes pass while the swirl is built',async()=>{
  const s=await build('swirl'),{cues,lit}=await load('/src/ending/swirl/place.ts')
  // Between the last street and the one window, no black that looks like a fault.
  assert.ok(cues.one-13.1<=.75&&cues.one-13.1>.5)
  for(let t=13.1;t<cues.one-1e-6;t+=.05)assert.equal(lit(t),0)
  assert.equal(lit(cues.one+.01),1);assert.equal(lit(cues.ten-.01),1);assert.equal(lit(cues.lift),10_000)
  for(const size of shapes){
    const at=t=>{s.update(frame('swirl',t,size));return read(s)}
    for(const [t,n,clock] of [[cues.one+.4,'1','12:43 AM'],[cues.hundred-.01,'10',null],[cues.thousands-.01,'100',null],[cues.lift+.1,'10,000',null]]){
      const all=at(t);assert.ok(all.includes(n),n+' at '+t+': '+all);if(clock)assert.ok(all.includes(clock),clock+' at '+t+': '+all)
      // The number says what it counts, one or many.
      assert.ok(all.includes(n==='1'?'window':'windows')&&!all.includes(n==='1'?'windows':'window'),n+' of what: '+all)
    }
    // Type is drawn after the lens, also where a turned tablet had it made anew.
    s.group.traverse(o=>{if(o.userData.over)assert.ok(o.layers.isEnabled(3)&&!o.layers.isEnabled(1),size+': type before the lens')})
    for(let t=19.8;t<22.4;t+=.2){const all=at(t);assert.ok(all.includes('In the film, 13 minutes later')&&all.includes('12:56 AM'),t+': '+all)}
  }
  s.dispose()
})
for(const id of ['swirl','music'])test(id+': a jump shows the same picture as playing there',async()=>{
  const s=await build(id),stops=[0,.8,3.1,6.6,8.4,10.3,12.2,13.9,15.6,17.3,18.9,19.4,20.7,22.3,23.6,25.1,26.95,28.1].filter(t=>t<lasts[id])
  for(const size of shapes){
    const played=new Map();let i=0
    for(let k=0;i<stops.length;k++){
      const t=k/60
      if(t>=stops[i]){s.update(frame(id,t,size));played.set(t,state(s,t));i++}else if(k%2===0)s.update(frame(id,t,size))
    }
    // There and back, in another order, and in another shape in between.
    const order=[...played.keys()].sort((a,b)=>Math.sin(a*91)-Math.sin(b*91))
    for(const t of order){
      s.update(frame(id,lasts[id]-t,shapes[(shapes.indexOf(size)+1)%4]));s.update(frame(id,t,size))
      same(state(s,t),played.get(t),`${size} at ${t.toFixed(2)}`)
    }
    // And in a station that has never shown anything else.
    if(size===shapes[0]||size===shapes[2]){
      const t=order[3],one=await build(id);one.update(frame(id,t,size));same(state(one,t),played.get(t),'fresh at '+t.toFixed(2));one.dispose()
    }
  }
  s.dispose()
})
for(const id of ['swirl','music'])test(id+': nothing stays on the graphics card',async()=>{
  made.length=0
  const s=await build(id),held=new Map(),gone=new Set()
  const hold=()=>{
    const add=(x,name)=>{if(x&&!held.has(x)&&!gone.has(x)){held.set(x,name);x.addEventListener('dispose',()=>{held.delete(x);gone.add(x)})}}
    s.group.traverse(o=>{
      if(!o.isMesh)return
      add(o.geometry,'geometry');add(o.material,'material')
      for(const [k,u] of Object.entries(o.material.uniforms??{}))for(const v of [u.value].flat())if(v?.isTexture)add(v,'texture '+k)
    })
    for(const t of made)add(t,'texture sent')
  }
  // Turned round while it plays, it paints its words again.
  for(const size of [...shapes,shapes[0]])for(let t=0;t<lasts[id];t+=1.3){s.update(frame(id,t,size));hold()}
  assert.ok(held.size>20)
  s.dispose()
  assert.deepEqual([...held.values()],[]);assert.equal(s.group.children.length,0)
})
for(const id of ['swirl','music'])test(id+': whoever jumps on while it is being built gets everything back',async()=>{
  const {make}=await load(`/src/ending/${id}/index.ts`)
  for(let stop=1,done=false;!done;stop++){
    made.length=0
    const s=make(kit()),steps=s.prepare(),held=new Set(),hold=x=>{if(x&&!held.has(x)){held.add(x);x.addEventListener('dispose',()=>held.delete(x))}}
    for(let i=0;i<stop;){
      const n=steps.next(),before=made.length;done=!!n.done
      for(const t of made.slice(0,before))if(!t.watched){t.watched=true;hold(t)}
      s.group.traverse(o=>{if(o.isMesh&&!o.watched){o.watched=true;hold(o.geometry);hold(o.material)}})
      if(done)break
      if(n.value==='wait')await new Promise(go=>setTimeout(go,1));else i++
    }
    steps.return();s.dispose()
    assert.equal(held.size,0,`stopped after ${stop} steps, ${held.size} are left`)
  }
})
test('the swirl made of lights follows the very paths of the opening',()=>{
  const steps=flowTable();let next
  do next=steps.next();while(!next.done)
  const a=next.value.image,b=openingFlow()
  assert.equal(a.height,b.count);assert.equal(a.data.length,b.data.length)
  for(let i=0;i<a.data.length;i++)assert.ok(Math.abs(a.data[i]-b.data[i])<1e-6,'value '+i)
})
test('the camera of the swirl never steps, whatever the shape of the picture, up to and into the music',async()=>{
  const {view}=await load('/src/ending/swirl/index.ts')
  for(const [w,h] of [[1280,720],[1024,768],[820,1180],[768,1024],[540,960],[590,1278]]){
    const at=t=>{const v=view({t,w,h,low:false});return [...v.position,...v.target,v.fov]}
    for(let i=1;i<27*20;i++){
      const t=i/20,a=at(t-1e-4),b=at(t+1e-4)
      a.forEach((x,k)=>assert.ok(Math.abs(b[k]-x)<.02,`${w}x${h} at ${t}: ${k<3?'place':k<6?'aim':'lens'} goes from ${x.toFixed(2)} to ${b[k].toFixed(2)}`))
    }
  }
})
test('what is read aloud and the pictures without motion follow the same times',async()=>{
  for(const id of ['swirl','music']){
    const s=await build(id)
    for(const list of [s.says.map(x=>x[0]),s.stills.map(x=>x[0])])list.forEach((t,i)=>assert.ok(t>=0&&t<lasts[id]&&(i===0||t>list[i-1]),id+' '+t))
    // A still never shows what has already gone, nor a version that is not playing.
    s.stills.forEach(([from,shows],i)=>{const to=s.stills[i+1]?.[0]??lasts[id];assert.ok(shows>=from-1e-6&&shows<=to+.51,id+' still '+from+' shows '+shows)})
    if(id==='music')for(const cue of [first,second,third]){assert.ok(s.says.some(([t])=>Math.abs(t-cue)<.01));assert.ok(s.stills.some(([t])=>Math.abs(t-cue)<.01))}
    s.dispose()
  }
})
test('strips stand in their place whether a browser counts them from the top or from the bottom, and a loaded picture is unpacked once',async()=>{
  const {send,strip}=await load('/src/ending/world/send.ts'),before=globalThis.createImageBitmap,rest=n=>new Promise(go=>setTimeout(go,n)),range=h=>Array.from({length:h},(_,y)=>y)
  const image=Object.assign(new Image(),{naturalWidth:1000,naturalHeight:907}),painted=Object.assign(canvas(),{width:1000,height:907})
  let open=0,whole=0,strips=0,refuse=false,decoded=0,fromBelow=false,card=[]
  image.decode=async()=>{decoded++}
  // Every bitmap knows which rows of the picture it holds, from the top.
  globalThis.createImageBitmap=async(from,...a)=>{
    const o=a.length%4?a.at(-1):{},turned=o.imageOrientation==='flipY',all=from.rows??range(907);let rows=[...all]
    if(a.length<2){if(from===image){if(refuse)throw Error('no room');assert.ok(decoded);whole++}if(turned)rows.reverse()}
    else{const [,y,,n]=a;if(from===image)assert.ok(refuse,'a strip comes from the unpacked picture');strips++;rows=turned&&fromBelow?rows.reverse().slice(y,y+n):turned?rows.slice(y,y+n).reverse():rows.slice(y,y+n)}
    open++;return {rows,closed:false,close(){assert.ok(!this.closed);this.closed=true;open--}}
  }
  const g=new Proxy({texSubImage2D:(...a)=>{assert.equal(a[8].rows.length,a[5]);a[8].rows.forEach((y,i)=>{assert.equal(card[a[3]+i],undefined);card[a[3]+i]=y})}},{get:(o,k)=>o[k]??(()=>0)}),r=()=>({...kit().renderer,initTexture(){},getContext:()=>g})
  const run=async(steps,most)=>{for(let n=0;n<most;){const s=steps.next();if(s.done)return s.value;if(s.value==='wait')await rest(1);else n++}}
  const goes=async(source,why)=>{card=[];strips=0;const t=await run(send(r(),source),99);await rest(5);assert.ok(t.isTexture);assert.deepEqual(card,range(907).reverse(),why);assert.ok(strips===5&&open===0,why)}
  try{
    for(fromBelow of [false,true]){
      const why='counted from '+(fromBelow?'below':'above')
      await goes(painted,'canvas, '+why);whole=0;await goes(image,'picture, '+why);assert.equal(whole,1)
      // Where the whole picture cannot be had, strip by strip from the <img>
      refuse=true;await goes(image,'picture without room, '+why);refuse=false
      for(const [turned,rows] of [[true,[13,12,11,10]],[false,[10,11,12,13]]]){const b=await strip(painted,10,1000,4,turned);assert.deepEqual(b.rows,rows);b.close()}
    }
    // Stopped after every step, also while the browser is still unpacking
    for(const source of [image,painted])for(let stop=1;stop<7;stop++)for(const more of [0,1]){
      card=[];const steps=send(r(),source);await run(steps,stop);for(let i=0;i<more;i++)steps.next();steps.return();await rest(5);assert.equal(open,0,'stopped after '+stop)
    }
  }finally{globalThis.createImageBitmap=before}
})
