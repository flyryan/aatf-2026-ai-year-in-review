import test from 'node:test'
import assert from 'node:assert/strict'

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
const {at,fade,slicing}=await import('../src/december/timing.ts')
const {unpack}=await import('../src/december/media.ts')
const {opening}=await import('../src/december/opening.ts')
const {project,layer}=await import('../src/december/projection.ts')
const {lyria}=await import('../src/december/music.ts')
const {agents}=await import('../src/december/windows.ts')
const {bsd}=await import('../src/december/arches.ts')
const {wedding}=await import('../src/december/invitation.ts')
const {stage}=await import('../src/december/stage.ts')
const {source}=await import('../src/overture/plates.ts')
globalThis.document={createElement:()=>paper(1,1),fonts:{status:'loaded'}}

class Bitmap{constructor(of){this.of=of;this.card=away?-1:card;this.width=of.width;this.height=of.height;open.add(this)}close(){open.delete(this)}}
const open=new Set()
globalThis.createImageBitmap=async im=>new Bitmap(im)
const painting=()=>new Proxy({},{get:(o,k)=>o[k]??={key:k,src:k,width:2200,height:1238,naturalWidth:2200,naturalHeight:1238,decode:async()=>{}}})
const next=layer(),reel=[['lyria',lyria,fade.lyria],['agents',agents,fade.agents],['bsd',bsd,.19],['wedding',wedding,fade.wedding]]
const scenes=[
  ['desktop',at.qwen+slicing,at.qwen+slicing+.1,['studio','tail','torso','head'],opening],
  ['planet',at.planet-fade.planet,at.waymo+fade.waymo,['sidereal','universe'],opening],
  ['lyria',at.lyria-fade.lyria,at.agents+fade.agents,['stage','case','postcard'],s=>project(s,reel,()=>next(s.w,s.h))],
  ['wedding',at.wedding-fade.wedding,at.opus,['sidereal','chip'],s=>project(s,reel,()=>next(s.w,s.h))]
]
for(const [name,from,to,keys,draw] of scenes)test('no frame of '+name+' waits for a picture to be unpacked',async()=>{
  open.clear();const art=painting(),c=paper(1920,1080).getContext('2d'),update=unpack(art)
  const reach=async t=>{update(t);await new Promise(setImmediate)}
  for(let t=from-4;t<from-.5;t+=1/60)await reach(t)
  assert.deepEqual([...open].map(b=>b.of.key).sort(),[...keys].sort())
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
  assert.equal(open.size,0)
})
test('December never holds the pictures of two scenes',async()=>{
  const update=unpack(painting()),sets=scenes.map(s=>s[3])
  for(let t=at.memory;t<at.pretraining;t+=1/20){
    update(t);await new Promise(setImmediate)
    const held=[...open].map(b=>b.of.key)
    assert.ok(sets.some(keys=>held.every(k=>keys.includes(k))),t+': '+held)
  }
  assert.equal(open.size,0)
})
for(const [name,from,to,keys,draw] of scenes)for(const [when,moment] of [['while its pictures are unpacked',from-1],['in the middle of it',from+.06]])
  test(name+' is whole again after the browser lost its graphics process '+when,async()=>{
    open.clear();const art=painting(),c=paper(1920,1080).getContext('2d'),update=unpack(art)
    let lost=0,back=0
    for(let t=from-4;t<(name==='desktop'?at.edit+3.5:to);t+=1/60){
      if(!lost&&t>=moment){card++;lost=t;reads=0;tell('webglcontextlost')}
      if(lost&&!back&&t>=lost+.4){back=t;tell('webglcontextrestored')}
      if(t>=from){
        drawn.clear();draw(stage(c,1920,1080,t,art))
        // The layers wait for the next process: to cut them reads a canvas back.
        const blank=[...drawn].filter(im=>empty(im)&&(im instanceof Bitmap||back&&im.width===1450))
        assert.equal(blank.length,0,t-from+': '+blank.map(im=>im.of?.key??'a layer of Skunky'))
      }
      if(lost&&!back&&moment>from)assert.equal(reads,0)
      update(t);await new Promise(setImmediate)
    }
    assert.ok(back);update(to+30);assert.equal(open.size,0)
  })
test('Skunky is cut once, and his layers are let go after the desktop',()=>{
  const art=painting(),c=paper(1920,1080).getContext('2d'),update=unpack(art);let cuts=0
  const make=document.createElement;document.createElement=()=>{const el=make();return Object.defineProperty(el,'width',{get:()=>el.w,set(v){el.w=v;if(v===1450)cuts++}})}
  const play=(from,to)=>{for(let t=from;t<to;t+=1/30){opening(stage(c,1920,1080,t,art));update(t)}}
  play(at.qwen,at.planet+fade.planet-.02);const once=cuts;play(at.planet+fade.planet,at.waymo)
  assert.equal(once,6);assert.equal(cuts,once)
  play(at.qwen+slicing+.1,at.qwen+slicing+.2);document.createElement=make
  // The shadow comes later, with the open layers.
  assert.equal(cuts,once+5)
})
