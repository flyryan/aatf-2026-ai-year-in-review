import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

// The making-of shows the film in a corner, and there Skunky has to act as he
// does in the film. Both are built here, on a card that draws nothing, and
// everything that they paint and point their cameras at is compared.
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
test.after(()=>server.close())
const nothing=()=>{},tell=(v,to)=>v instanceof Path2D?v.said:v&&typeof v==='object'&&'width' in v?v.src??'canvas':v&&typeof v==='object'&&'elements' in v?[...v.elements]:v
globalThis.Path2D=class{constructor(d){this.said=[typeof d==='object'?d.said:d]}}
for(const k of ['moveTo','lineTo','bezierCurveTo','quadraticCurveTo','closePath','ellipse','arc','rect','addPath'])Path2D.prototype[k]=function(...a){this.said.push(k,...a.map(tell))}
// It agrees to everything.
function card(canvas){
  const names=new Map,says={
    canvas,getParameter:p=>p===gl.VERSION?'WebGL 2.0':p===gl.SHADING_LANGUAGE_VERSION?'WebGL GLSL ES 3.00':p===gl.VIEWPORT||p===gl.SCISSOR_BOX?[0,0,16,16]:16,
    getShaderPrecisionFormat:()=>({precision:23,rangeMin:127,rangeMax:127}),getContextAttributes:()=>({}),getSupportedExtensions:()=>[],getExtension:()=>null,
    getProgramParameter:()=>true,getShaderParameter:()=>true,getProgramInfoLog:()=>'',getShaderInfoLog:()=>'',
    isContextLost:()=>false,getAttribLocation:()=>-1,checkFramebufferStatus:()=>gl.FRAMEBUFFER_COMPLETE,getError:()=>0
  }
  const gl=new Proxy(says,{get:(_,k)=>{
    if(k in says)return says[k]
    if(typeof k!=='string')return undefined
    if(/^[A-Z][A-Z0-9_]*$/.test(k)){if(!names.has(k))names.set(k,1000+names.size);return names.get(k)}
    return k.startsWith('create')?()=>({}):nothing
  }})
  return gl
}
class Canvas{
  width=300;height=150;style={};notes=[];clientWidth=960;clientHeight=540
  addEventListener(){}
  removeEventListener(){}
  getContext(kind){return this.context??=kind==='2d'?this.pen():card(this)}
  pen(){
    const {notes}=this,state={canvas:this}
    return new Proxy(state,{set:(_,k,v)=>{state[k]=v;notes.push([k,v]);return true},get:(_,k)=>k in state?state[k]:(...a)=>{
      notes.push([k,...a.map(tell)])
      return k.startsWith('create')?{addColorStop:(...s)=>notes.push(['stop',...s])}:k==='measureText'?{width:10}:k==='getImageData'?{data:new Uint8ClampedArray(4)}:undefined
    }})
  }
}
class Picture{
  src='';width=1500;height=1500;naturalWidth=1500;naturalHeight=1500;complete=true
  async decode(){}
}
Object.assign(globalThis,{HTMLCanvasElement:Canvas,HTMLImageElement:Picture,Image:Picture,self:globalThis,window:globalThis,devicePixelRatio:1,
  requestAnimationFrame:()=>0,cancelAnimationFrame:nothing,// The film paints the room behind the town in half the size, except where it is recorded. The strokes
  // are the same (opus-plate.mjs), and like this they can be compared.
  location:{search:'?capture',href:'https://film.test/?capture'},
  document:{createElement:()=>new Canvas,addEventListener:nothing,removeEventListener:nothing,querySelector:()=>null,fonts:{load:async()=>[]}}})
const load=p=>server.ssrLoadModule(p)
const {Stage}=await load('/src/opus/stage.ts'),{Opus,card:still}=await load('/src/opus/film.ts'),{load:pictures}=await load('/src/opus/art.ts')
const {open}=await load('/src/breakdown/view.ts')
let taken=[]
Stage.prototype.warm=function*(){}
Stage.prototype.render=function(v){
  const {glider:{root:g}}=this,corner=v.arm&&[v.arm.b,...[[0,0],[1,0],[0,1]].flatMap(([x,y])=>v.arm.seat(x,y))]
  // What is on the painting behind the town by now.
  taken.push({painted:JSON.stringify(this.plate.image.notes),range:v.range,view:{eye:[...v.eye],at:[...v.at],fov:v.fov,roll:v.roll,plate:v.plate,pencil:v.pencil,thread:v.thread,beat:v.beat,arm:corner,
    focus:v.look.focus,aperture:v.look.aperture,plane:g.visible&&[...g.position,...g.quaternion]}})
  return this.canvas
}
const url=p=>'./'+p
globalThis.fetch=async()=>({ok:true,json:async()=>({lines:[],tiles:{}})})
const art=await pictures(),[w,h]=[960,540]
async function both(reduced=false){
  const corner=new Canvas;corner.width=w;corner.height=h
  const room=await open(new Canvas,{film:corner,reduced,url,frame:nothing,lost:()=>assert.fail('lost')})
  room.resize(w,h,1,{left:0,top:0,width:w,height:h});room.tool('set')
  const film=new Opus(new Canvas,art);film.resize(w,h);assert.ok(film.stage)
  let ms=performance.now()
  const see=(stage,draw)=>{const {notes}=stage.plate.image;notes.length=0;taken=[];draw();return taken[0]}
  return {
    room,
    film:b=>see(film.stage,()=>film.frameAt(b*.4,reduced)),
    // The film counts in seconds. This is the beat that it makes of them.
    corner:b=>{room.play(()=>b*.4/.4);return see(room.stage,()=>room.draw(ms+=16))}
  }
}
const span=(from,to,step)=>Array.from({length:Math.floor((to-from)/step+1e-6)+1},(_,i)=>+(from+i*step).toFixed(3))
const same=({film,corner},beats)=>{
  for(const b of beats){
    const a=film(b),c=corner(b)
    assert.ok(a.painted.length>100||b>78&&b<116,'nothing was painted at beat '+b)
    assert.deepEqual(c.view,a.view,'the camera at beat '+b)
    assert.equal(c.painted,a.painted,'Skunky and his room at beat '+b)
  }
}

test('the corner shows the whole film as it is, from the bar in which the plane comes in',async()=>{
  // After the last beat the film folds the next scene up, which the room doesn't have.
  same(await both(),span(-4,140,.5))
})

test('and the picture cards of reduced motion',async()=>{
  same(await both(true),[-4,...span(0,136,4)])
})

test('Play from the start begins with the plane, and the desk paints his arm where the film holds it out',async()=>{
  const {lead}=await load('/src/breakdown/copy.ts'),{prelude,beat}=await load('/src/opus/cues.ts')
  assert.equal(lead*beat,prelude)
  const {room,corner}=await both()
  room.play(()=>-99);taken=[];room.draw(performance.now()+99);const first=taken[0].view.eye
  assert.deepEqual(corner(-lead).view.eye,first)
  corner(130)
  // Once for the corner, with his arm in the town, and once for the card on the desk without it.
  const [film,desk]=taken
  assert.ok(film.view.arm&&!desk.view.arm)
  assert.doesNotMatch(film.painted,/offer-arm/);assert.match(desk.painted.slice(film.painted.length-1),/offer-arm/)
})

test('on an upright phone the whole set is within sight at any time',async()=>{
  // Without motion the view is there at once.
  const {room}=await both(true);let most=0,ms=performance.now()
  room.resize(390,844,1,{left:0,top:0,width:390,height:844})
  for(const b of span(0,140,10)){
    room.play(()=>b);taken=[];room.draw(ms+=100)
    const {range=260,view:{eye,at}}=taken[1],far=Math.hypot(...eye.map((v,i)=>v-at[i]));most=Math.max(most,far)
    assert.ok(range>=far+100,'from '+far.toFixed()+' away only '+range+' are seen at beat '+b)
  }
  // Which is further than the film ever looks.
  assert.ok(most>260,String(most))
})

test('in the making-of his eyes and his head follow the tree as in the film',async()=>{
  const pair=await both()
  same(pair,span(47.6,55.4,.2))
  assert.match(pair.corner(51).painted,/tree-heads/)
})

test('with reduced motion both hold the same picture of it',async()=>{
  same(await both(true),[48,51,55])
})

test('without the tree he looks down at the town and never up in awe',async()=>{
  const pair=await both(),{room}=pair,{follow,watch,loose}=await load('/src/opus/follow.ts')
  room.toggle('tree',false)
  for(const b of span(49.8,55.4,.2)){
    const {painted}=pair.corner(b)
    assert.match(painted,/tree-heads/,'beat '+b)
    assert.doesNotMatch(painted,/opus\/awe/,'beat '+b)
  }
  const bare=47.7,pose=()=>({turn:0,y:0,gaze:{wide:.3}})
  assert.ok(loose(bare))
  for(const b of span(49.8,55.4,.1)){
    const {who,look,turn,lids}=follow(b,16/9,pose(),false,bare)
    assert.equal(who,'low','beat '+b)
    assert.ok(look[1]<=.05&&turn<-7,'he looks up at beat '+b+': '+look+', '+turn)
    assert.ok(lids>=0&&lids<=1)
  }
  for(const b of [48,48.8,49.6]){const p=pose();watch(b,16/9,p,bare);assert.ok(p.gaze.down>0,'beat '+b)}
  // Folded away while it stands, it takes his eyes down with it.
  const turns=span(47.7,54,.3).reverse().map(tree=>follow(54,16/9,pose(),false,tree).turn)
  assert.ok(turns[0]>-3&&turns.at(-1)<-10,turns.join())
})

test('the pencil’s shadow lies still on the hill once the pencil is out of the picture',async()=>{
  const film=new Opus(new Canvas,art);film.resize(w,h);const {stage}=film;stage.ready()
  // How far its upper end swings to and fro in one picture of the film. That end throws the shadow.
  const end=b=>{stage.pose(b,false);const {position:p,rotation:r}=stage.pencil;return p.z+21*Math.cos(r.z)*Math.sin(r.x)}
  const swing=(from,to)=>{let most=0;for(let b=from;b+1/24<to;b+=1/24)most=Math.max(most,Math.abs(end(b+1/24)-end(b)));return most}
  // From its first stroke on the second line to the cut. The first line is written in full view.
  const hidden=swing(15.16,15.4),seen=swing(12.2,13)
  assert.ok(hidden<.05,'it swings by '+hidden.toFixed(2));assert.ok(seen>.3,'it no longer writes: '+seen.toFixed(2))
})
