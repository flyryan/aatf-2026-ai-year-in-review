import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {basename} from 'node:path'

class Shape{moveTo(){}lineTo(){}bezierCurveTo(){}quadraticCurveTo(){}arc(){}ellipse(){}rect(){}roundRect(){}addPath(){}closePath(){}}
globalThis.Path2D??=Shape
globalThis.DOMMatrix??=class{}
// Whatever was painted before the browser lost its graphics process is empty.
let card=0,reads=0,away=false
const ears={webglcontextlost:[],webglcontextrestored:[]},tell=k=>{away=k==='webglcontextlost';ears[k].forEach(f=>f({preventDefault(){}}))}
const drawn=new Set(),empty=im=>'card' in im&&im.card<card
const paper=(width,height)=>{
  const canvas={width,height,card}
  const c=new Proxy({canvas,globalAlpha:1},{get:(o,k)=>k in o?o[k]:k==='drawImage'?im=>drawn.add(im):k==='fillRect'?()=>{canvas.card=card}:
    k==='getTransform'?()=>({a:1,b:0,c:0,d:1,e:0,f:0}):k==='measureText'?()=>({width:9}):k==='getImageData'?()=>{reads++;return {data:[]}}:
    /^create/.test(k)?()=>({addColorStop(){},setTransform(){}}):()=>{}})
  canvas.getContext=()=>c
  canvas.addEventListener=(k,f)=>ears[k].push(f)
  return canvas
}
const {at,fade,slicing,end}=await import('../src/december/timing.ts')
const {unpack,late}=await import('../src/december/media.ts')
const {opening}=await import('../src/december/opening.ts')
const {project,layer}=await import('../src/december/projection.ts')
const {lyria}=await import('../src/december/music.ts')
const {agents}=await import('../src/december/windows.ts')
const {grants,oversight}=await import('../src/december/inquiry.ts')
const {bsd}=await import('../src/december/arches.ts')
const {wedding}=await import('../src/december/invitation.ts')
const {hidden,shown}=await import('../src/december/rollcall.ts')
const {vote}=await import('../src/december/vote.ts')
const {metr}=await import('../src/december/metr.ts')
const {thousands}=await import('../src/december/thousands.ts')
const {slowdown}=await import('../src/december/slowdown.ts')
const {cues:story}=await import('../src/december/strait.ts')
const {seen}=await import('../src/december/lineside.ts')
const {stage}=await import('../src/december/stage.ts')
const {source}=await import('../src/overture/plates.ts')
globalThis.document={createElement:()=>paper(1,1),fonts:{check:()=>true}}

class Bitmap{constructor(of){this.of=of;this.card=away?-1:card;this.width=of.width;this.height=of.height;open.add(this)}close(){open.delete(this)}}
const open=new Set()
globalThis.createImageBitmap=async im=>new Bitmap(im)
const painting=()=>new Proxy({},{get:(o,k)=>o[k]??={key:k,src:k,width:2200,height:1238,naturalWidth:2200,naturalHeight:1238,decode:async()=>{}}})
// An unpacked picture takes four bytes for each of its pixels.
const files=readdirSync('public',{recursive:true}).filter(f=>f.endsWith('.webp')),sizes={}
const pixels=key=>sizes[key]??=(()=>{
  const all=files.filter(f=>basename(f)===key+'.webp'),b=readFileSync('public/'+(all.find(f=>f.startsWith('december'))??all[0])),kind=b.toString('latin1',12,16)
  if(kind==='VP8 ')return (b.readUInt16LE(26)&16383)*(b.readUInt16LE(28)&16383)
  if(kind==='VP8L'){const n=b.readUInt32LE(21);return ((n&16383)+1)*((n>>>14&16383)+1)}
  return (b.readUIntLE(24,3)+1)*(b.readUIntLE(27,3)+1)
})()
const next=layer(),reel=[['lyria',lyria,fade.lyria],['agents',agents,fade.agents],['grants',grants,.184],['oversight',oversight,0],['bsd',bsd,.19],['wedding',wedding,fade.wedding],['vote',vote,0],['metr',metr,0],['thousands',thousands,.2],['slowdown',slowdown,.2]]
// The landing keeps the last scene running on Skunky's monitor.
const scenes=[
  ['desktop',at.qwen+slicing,at.qwen+slicing+.4,['studio','tail','torso','head','arm'],opening],
  ['locks',at.locks-.4,at.edit+.16,['lock-old','lock-close','lock-barrel','lock-front','lock-rail'],opening],
  ['planet',at.planet-fade.planet,at.waymo+fade.waymo,['sidereal','universe'],opening],
  ['lyria',at.lyria-fade.lyria,at.agents+fade.agents,['stage','case','postcard'],s=>project(s,reel,()=>next(s.w,s.h))],
  // The study is under the laboratory: it comes into sight before the cut.
  ['oversight',at.oversight-.3,at.bsd+.19,[...late.oversight,'drafting-table'],s=>project(s,reel,()=>next(s.w,s.h))],
  ['bsd',at.bsd-.19,at.wedding+fade.wedding,['archive','torus'],s=>project(s,reel,()=>next(s.w,s.h))],
  ['wedding',at.wedding-fade.wedding,at.opus,['sidereal','chip'],s=>project(s,reel,()=>next(s.w,s.h))],
  ['chamber',at.vote,at.vote+hidden,['bezel','chamber','chamber-light'],s=>project(s,reel,()=>next(s.w,s.h))],
  ['quay',at.vote+shown,at.metr,['quay','quay-light'],s=>project(s,reel,()=>next(s.w,s.h))],
  // The sky of the street is also the one over the city after it.
  ['metr',at.metr,at.slowdown+.2,[...late.metr,'sidereal'],s=>project(s,reel,()=>next(s.w,s.h))],
  ['slowdown',at.slowdown-.2,end+12,late.slowdown.filter(k=>k.startsWith('cab')),s=>project(s,reel,()=>next(s.w,s.h))],
  // Two more stories stand by its track.
  ['arcade',at.slowdown+seen.glass[0],at.slowdown+seen.glass[1],['torus'],s=>project(s,reel,()=>next(s.w,s.h))],
  ['lock on the gate',at.slowdown+seen.gate[0],at.slowdown+seen.gate[1],['lock-old','lock-pins'],s=>project(s,reel,()=>next(s.w,s.h))],
  // The desk and the strait take the picture away from the cab.
  ['desk',at.slowdown+story.fills-.2,at.slowdown+story.sinks[1]+.3,['strait-desk','strait-ink'],s=>project(s,reel,()=>next(s.w,s.h))],
  ['strait',at.slowdown+story.sinks[0],at.slowdown+story.back,['strait','strait-checker'],s=>project(s,reel,()=>next(s.w,s.h))]
]
// Where one follows straight after the other, the next is unpacked while this one is on screen.
const pairs=[['desktop','locks'],['oversight','bsd'],['bsd','wedding'],['chamber','quay'],['chamber','metr'],['quay','metr'],['metr','slowdown'],['slowdown','arcade'],['arcade','slowdown'],['slowdown','lock on the gate'],['lock on the gate','slowdown'],['arcade','lock on the gate'],['slowdown','desk'],['desk','slowdown'],['slowdown','strait'],['strait','slowdown'],['desk','strait'],['strait','desk']],of=name=>scenes.find(s=>s[0]===name)[3]
const beside=name=>pairs.filter(p=>p[1]===name).flatMap(p=>of(p[0]))
// The sheets of the locks are painted from these two, before their scene.
const sheets=['lock-pins','lock-roof'],after=name=>[...pairs.filter(p=>p[0]===name).flatMap(p=>of(p[1])),...name==='desktop'?sheets:[]]
for(const [name,from,to,keys,draw] of scenes)test('no frame of '+name+' waits for a picture to be unpacked',async()=>{
  open.clear();const art=painting(),c=paper(1920,1080).getContext('2d'),update=unpack(art)
  const reach=async t=>{update(t);await new Promise(setImmediate)}
  for(let t=from-4;t<from-.5;t+=1/60)await reach(t)
  // The scene on screen may still hold its own.
  assert.deepEqual([...open].map(b=>b.of.key).filter(k=>!beside(name).includes(k)).sort(),[...keys].sort())
  const used=new Set()
  // From the first faint frame until the next scene has covered it.
  for(let t=from+.001;t<to;t+=1/30){
    await reach(t);drawn.clear();draw(stage(c,1920,1080,t,art))
    for(const k of keys){
      assert.ok(!drawn.has(art[k]),k+' '+(t-from))
      if(drawn.has(source(art[k])))used.add(k)
    }
  }
  assert.deepEqual([...used].sort(),[...keys].sort())
  await reach(to+.5)
  assert.deepEqual([...open].map(b=>b.of.key).filter(k=>!after(name).includes(k)),[])
})
test('December holds the pictures of one scene, or of two that follow each other',async()=>{
  const update=unpack(painting()),sets=scenes.map(s=>s[3])
  // What stays on screen of the one, with all of the other.
  sets.push([...sheets,...of('locks')],['drafting-table','archive','torus'],['archive','torus','sidereal','chip'])
  for(let t=at.memory;t<at.pretraining;t+=1/20){
    update(t);await new Promise(setImmediate)
    const held=[...open].map(b=>b.of.key)
    assert.ok(sets.some(keys=>held.every(k=>keys.includes(k))),t+': '+held)
    const size=held.reduce((n,k)=>n+pixels(k),0)
    assert.ok(size<8.3e6,t+': '+size+' pixels in '+held)
  }
  assert.equal(open.size,0)
})
test('the chamber is gone before the street is unpacked',async()=>{
  const update=unpack(painting());let most=0
  for(let t=at.cosmos;t<end+13;t+=1/20){
    update(t);await new Promise(setImmediate)
    const held=[...open].map(b=>b.of.key),size=held.reduce((n,k)=>n+pixels(k),0)
    assert.ok(!held.includes('chamber')||!late.metr.some(k=>held.includes(k)),t+': '+held)
    if(size>most)most=size
  }
  // The quay beside all of the street, in the last half second of the vote.
  assert.ok(most<11.5e6,most+' pixels');assert.equal(open.size,0)
})
for(const [name,from,to,keys,draw] of scenes)for(const [when,moment] of [['while its pictures are unpacked',from-1],['as it begins',from-.2],['in the middle of it',from+.06]])
  test(name+' is whole again after the browser lost its graphics process '+when,async()=>{
    open.clear();const art=painting(),c=paper(1920,1080).getContext('2d'),update=unpack(art)
    let lost=0,back=0
    for(let t=from-4;t<(name==='desktop'?at.edit+3.5:to);t+=1/60){
      if(!lost&&t>=moment){card++;lost=t;reads=0;tell('webglcontextlost')}
      if(lost&&!back&&t>=lost+.4){back=t;tell('webglcontextrestored')}
      if(t>=from){
        drawn.clear();draw(stage(c,1920,1080,t,art))
        // Until the next process is there, the layers are drawn from the files.
        const blank=[...drawn].filter(im=>(empty(im)||lost&&!back&&'card' in im)&&(im instanceof Bitmap||im.width===1450))
        assert.equal(blank.length,0,t-from+': '+blank.map(im=>im.of?.key??'a layer of Skunky'))
      }
      // To cut them reads a canvas back, and that would hold up the page.
      if(lost&&!back)assert.equal(reads,0,'a canvas was read '+(t-from)+' after the start')
      update(t);await new Promise(setImmediate)
    }
    assert.ok(back);update(end+30);assert.equal(open.size,0)
  })
// Painted once and kept: the lamps' beams on the dance floor, the glow of every lamp, and his shadow on the desk.
for(const [name,moment,width] of [['lyria',at.lyria+8.9,64],['lyria',at.lyria+8.9,256],['oversight',at.resignation+1.5,201]])test('the soft light of '+name+', '+width+' wide, is painted again after such a stop',()=>{
  const draw=scenes.find(s=>s[0]===name)[4],art=painting(),c=paper(1920,1080).getContext('2d')
  const look=t=>{drawn.clear();draw(stage(c,1920,1080,t,art));return [...drawn].filter(im=>'card' in im&&im.width===width)}
  assert.ok(look(moment).length);card++;tell('webglcontextlost');tell('webglcontextrestored')
  const after=look(moment+.05);assert.ok(after.length);assert.ok(!after.some(empty))
})
test('Skunky is cut once, and his layers are let go after the desktop',()=>{
  const art=painting(),c=paper(1920,1080).getContext('2d'),update=unpack(art);let cuts=0
  const make=document.createElement;document.createElement=()=>{const el=make();return Object.defineProperty(el,'width',{get:()=>el.w,set(v){el.w=v;if(v===1450)cuts++}})}
  const play=(from,to)=>{for(let t=from;t<to;t+=1/30){opening(stage(c,1920,1080,t,art));update(t)}}
  play(at.qwen,at.planet+fade.planet-.02);const once=cuts;play(at.planet+fade.planet,at.waymo)
  // Room, shade, him at the desk and without it, both scarves, chin, and the sheets' shadow.
  assert.equal(once,8);assert.equal(cuts,once)
  play(at.qwen+slicing+.1,at.qwen+slicing+.4);document.createElement=make
  // The shadow comes later, with the open layers.
  assert.equal(cuts,once+7)
})

// A canvas that writes down everything that is painted on it.
function recorder(sheets,refused=()=>false){
  globalThis.Path2D??=class{constructor(){return new Proxy(this,{get:()=>()=>{}})}}
  globalThis.document={createElement(){
    const log=[],canvas={log};sheets.push(log)
    const c=new Proxy({canvas},{
      get:(o,name)=>name in o?o[name]:(...v)=>{log.push([name,...v.map(x=>typeof x==='object'?'object':x)]);return {addColorStop:(...v)=>log.push(['stop',...v])}},
      set:(o,name,value)=>{log.push([name,typeof value==='object'?'object':value]);return true}
    })
    canvas.getContext=()=>refused()?null:c
    return canvas
  }}
}
test('The three galaxies come out the same in steps, and a jump gets all of them at once',async()=>{
  const {develop,developed,clearDisks}=await import('../src/december/universe.ts'),{shown}=await import('../src/overture/kept.ts')
  // From here on somebody listens for a stop of the graphics.
  const over=shown(()=>{});let refuse=0
  const was=globalThis.document,sheets=[],drawn=()=>sheets.reduce((n,log)=>n+log.length,0)
  const big=()=>sheets.filter(log=>log.length>9000)
  recorder(sheets,()=>refuse>0&&!--refuse)
  try{
    const parts=[]
    for(let n=-1;n!==drawn();){n=drawn();develop();parts.push(drawn()-n)}
    const all=drawn(),whole=big()
    assert.equal(whole.length,3)
    assert.ok(parts.length>50&&parts.length<90,parts.length+' steps')
    assert.ok(Math.max(...parts)<all/25,Math.max(...parts)+' of '+all)
    developed();assert.equal(drawn(),all)
    // Left in the middle, they begin anew.
    clearDisks();sheets.length=0;for(let i=0;i<30;i++)develop()
    clearDisks();sheets.length=0;developed()
    assert.deepEqual(big(),whole)
    // Begun in steps and finished by a jump.
    clearDisks();sheets.length=0;for(let i=0;i<30;i++)develop()
    developed();assert.deepEqual(big(),whole)
    // A stop of the graphics takes them, in the middle or finished.
    for(const steps of [30,99]){
      clearDisks();for(let i=0;i<steps;i++)develop()
      card++;tell('webglcontextlost');tell('webglcontextrestored');sheets.length=0
      developed();assert.deepEqual(big(),whole)
    }
    // Refused a canvas once, whichever it is: the next picture begins that galaxy anew.
    for(const which of [1,2,3])for(const all of [()=>{for(let i=0;i<99;i++)develop()},developed]){
      clearDisks();sheets.length=0;refuse=which;assert.throws(all);assert.equal(refuse,0)
      all();assert.deepEqual(big(),whole)
    }
  }finally{over();clearDisks();globalThis.document=was}
})
