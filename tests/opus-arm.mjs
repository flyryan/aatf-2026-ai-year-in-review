import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

// The arm that holds out the pencil is not part of him in the drawing. The town
// draws it from a sheet of its own, and without a town the studio does.
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
test.after(()=>server.close())
globalThis.Path2D=class{constructor(d){this.d=d}}
for(const k of ['moveTo','lineTo','bezierCurveTo','quadraticCurveTo','closePath','ellipse','arc','rect'])Path2D.prototype[k]=()=>{}
globalThis.HTMLCanvasElement??=class{}
globalThis.self??=globalThis;globalThis.requestAnimationFrame??=()=>0;globalThis.cancelAnimationFrame??=()=>{}
globalThis.location??={search:'',href:'https://film.test/'}
// Every canvas notes down which pictures are drawn on it, and inside what.
function pen(canvas,drawn,within){
  const state={canvas},kept=[];let clip
  return new Proxy(state,{get:(_,k)=>k in state?state[k]:(...a)=>{
    if(k==='save')kept.push(clip)
    if(k==='restore')clip=kept.pop()
    if(k==='clip')clip=a[0]?.d
    if(k==='drawImage'){drawn?.push(a[0].name);within?.push(clip)}
    return k.startsWith('create')?{addColorStop(){}}:k==='measureText'?{width:10}:k==='getImageData'?{data:new Uint8ClampedArray(4)}:undefined
  }})
}
const canvas=(width,height,...notes)=>{const c={width,height,style:{},addEventListener(){},removeEventListener(){}},g=pen(c,...notes);c.getContext=()=>g;return c}
globalThis.document??={createElement:()=>canvas(300,150),addEventListener(){},removeEventListener(){},querySelector:()=>null}
const load=p=>server.ssrLoadModule(p)
const {studio}=await load('/src/opus/film.ts'),{view}=await load('/src/opus/shots.ts'),{Stage}=await load('/src/opus/stage.ts')
const art=new Proxy({},{get:(_,name)=>({name,width:880,height:320,naturalWidth:880,naturalHeight:320,complete:true})})
const shapes=[[1920,1080],[1080,1920],[360,800]],beats=[123.7,127,128.5,130.5,131.6,132.3,136.9]
function shown(b,[w,h],town){
  const drawn=[],within=[],shot=view(b,w/h)
  studio(canvas(w,h,drawn,within).getContext(),art,b,shot,false,town,false,undefined,h/w,true)
  return {drawn,within,view:shot.view}
}

test('the town is given his arm, and the studio behind it leaves it out',()=>{
  for(const size of shapes)for(const b of beats){
    const {drawn,view:v}=shown(b,size,true),at=size.join('x')+' at beat '+b
    assert.ok(v.arm,at+': the town has no arm')
    assert.equal(v.arm.b,b)
    const place=v.arm.seat(.6,.8)
    assert.ok(place.length===2&&place.every(Number.isFinite),at)
    assert.ok(drawn.includes('offer'),at+': he is not there')
    assert.ok(!drawn.includes('offer-arm'),at+': two arms')
  }
  assert.equal(shown(110,shapes[0],true).view.arm,undefined,'only while he offers the pencil')
})

test('without a town the studio draws his arm itself',()=>{
  for(const size of shapes)for(const b of beats){
    const {drawn,view:v}=shown(b,size,false),at=size.join('x')+' at beat '+b
    assert.equal(drawn.filter(n=>n==='offer-arm').length,2,at+': forearm and paw')
    assert.ok(drawn.indexOf('offer')<drawn.indexOf('offer-arm'),at+': he hides it')
    assert.equal(v.arm,undefined,at)
  }
})

test('without a town no page hides him, so all of him ducks behind the desk',()=>{
  // The edge of the desk in the drawing, and how far below it he may show.
  const over=(b,size)=>{
    const {drawn,within}=shown(b,size,false)
    return drawn.flatMap((n,i)=>{
      if(n!=='offer'&&n!=='offer-arm')return []
      const [,right,left]=within[i].match(/^M-400 -900H1700V([\d.]+)L-400 ([\d.]+)Z$/)??assert.fail(n+' at beat '+b+' shows inside '+within[i])
      return +left+(900+400)/2100*(right-left)-(381+(900-116)*.119)
    })
  }
  for(const size of shapes){
    // His arm lies on the desk while he offers the pencil.
    for(const b of [123.7,127,130.9])assert.ok(over(b,size).every(d=>d>40),size.join('x')+' at beat '+b)
    for(const b of [132.7,133,136.9])assert.deepEqual(over(b,size).map(d=>+d.toFixed(3)),[0,0,0],size.join('x')+' at beat '+b)
  }
})

// A graphics card that agrees to everything and draws nothing.
function card(){
  const names=new Map,says={
    getParameter:p=>p===gl.VERSION?'WebGL 2.0':p===gl.SHADING_LANGUAGE_VERSION?'WebGL GLSL ES 3.00':p===gl.VIEWPORT||p===gl.SCISSOR_BOX?[0,0,16,16]:16,
    getShaderPrecisionFormat:()=>({precision:23,rangeMin:127,rangeMax:127}),getContextAttributes:()=>({}),getSupportedExtensions:()=>[],getExtension:n=>n==='WEBGL_lose_context'?{loseContext(){}}:null,
    getProgramParameter:(_,p)=>p===gl.LINK_STATUS||p===gl.COMPLETION_STATUS_KHR?true:0,getShaderParameter:()=>true,getProgramInfoLog:()=>'',getShaderInfoLog:()=>'',
    isContextLost:()=>false,getAttribLocation:()=>-1,checkFramebufferStatus:()=>gl.FRAMEBUFFER_COMPLETE,getError:()=>0
  }
  const gl=new Proxy(says,{get:(_,k)=>{
    if(k in says)return says[k]
    if(typeof k!=='string')return undefined
    if(/^[A-Z][A-Z0-9_]*$/.test(k)){if(!names.has(k))names.set(k,1000+names.size);return names.get(k)}
    return k.startsWith('create')?()=>({}):()=>undefined
  }})
  return gl
}
function town(){
  const [w,h]=shapes[0],gl=card(),screen=canvas(w,h);gl.canvas=screen
  const stage=new Stage(screen,gl,art,canvas(w,h),canvas(1024,1024),false)
  while(stage.grow());
  stage.resize(w,h)
  return stage
}

test('the town shows the arm and its shadow, and only when it is given one',()=>{
  const stage=town(),{reach}=stage,seen=[],{renderer:r}=stage
  assert.ok(reach,'the town has no sheet for it')
  let up=false;for(let o=reach.root;o;o=o.parent)up||=o===stage.scene
  assert.ok(up,'it is not in the town')
  r.render=scene=>{seen.push(scene===stage.scene?reach.root.visible?'arm':'town':scene===reach.shade?'shadow':'')}
  const draw=(b,arm)=>{
    seen.length=0;const {view:v}=shown(b,shapes[0],true);if(!arm)v.arm=undefined
    stage.pose(b,false);stage.render(v,0);return [...seen]
  }
  const held=draw(130.5,true)
  assert.ok(held.includes('arm')&&held.includes('shadow'),held.join())
  // Its sheet lies between the camera and the studio, in front of the camera.
  const at=reach.root.children[0].geometry.getAttribute('position')
  assert.ok(at.array.every(Number.isFinite)&&at.array.some(v=>v!==0))
  const none=draw(130.5,false)
  assert.ok(!none.includes('arm')&&!none.includes('shadow'),none.join())
  stage.dispose()
})

test('the arm goes when the town goes',()=>{
  const stage=town(),{reach}=stage,parts=new Map([['texture',reach.texture]])
  for(const [name,root] of [['sheet',reach.root],['shadow',reach.shade]])root.traverse(o=>{
    if(!o.geometry)return
    parts.set(name+' geometry '+parts.size,o.geometry);parts.set(name+' material '+parts.size,o.material)
  })
  assert.ok(parts.size>=7,[...parts.keys()].join())
  const kept=new Set(parts.keys())
  for(const [name,part] of parts)part.addEventListener('dispose',()=>kept.delete(name))
  stage.dispose()
  assert.deepEqual([...kept],[],'still held')
})
