// Canvases for Node that draw nothing, but know whether anything is on them. `stop()` does
// what a browser does when its graphics process ends and the next one is there: every canvas
// and every bitmap is empty from then on, everything on a graphics card is gone, and only
// WebGL canvases hear of it. Whatever is drawn from an empty canvas afterwards is noted.
export const faults=new Map()
export const count={canvases:0,stops:0}
let now=0
export const era=()=>now
const heard=new Set()
Error.stackTraceLimit=14
const here=()=>Error().stack
const fault=(kind,from)=>{
  const id=kind+'\n'+from.made
  const f=faults.get(id)
  if(f)f.times++
  else faults.set(id,{kind,made:from.made,seen:here(),times:1,when:fault.when})
}
// All that is drawn while `work` runs, one line for each act, with the place it came from. A
// scene that has lost its 3D and falls back to a flat picture draws from nothing empty, but
// it no longer draws what it drew before.
let acts
export function acted(work){const mine=acts=[];try{work()}finally{acts=undefined}return mine}
const round=n=>typeof n==='number'?Math.round(n*100)/100:typeof n==='string'?n:''
const note=(what,...more)=>{if(acts)acts.push({what:what+' '+more.map(round).join(' '),from:Error()})}
const named=im=>(im.address?.replace(/^.*\/|\?.*/g,'')??im.constructor.name)+' '+(im.naturalWidth??im.width)+'x'+(im.naturalHeight??im.height)
// Pictures that are drawn: files never fail, all else may be empty.
const empty=what=>what&&what.era!==undefined&&what.era!==now&&!what.forever&&what.width&&what.height
const check=(what,how)=>{if(empty(what))fault(how,what)}

const by=([A,B,C,D,E,F],[a,b,c,d,e,f])=>[A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,A*e+C*f+E,B*e+D*f+F]
class Matrix{
  constructor(m=[1,0,0,1,0,0]){if(!Array.isArray(m))m=[m.a,m.b,m.c,m.d,m.e,m.f];[this.a,this.b,this.c,this.d,this.e,this.f]=m}
  get list(){return [this.a,this.b,this.c,this.d,this.e,this.f]}
  multiply(m){return new Matrix(by(this.list,new Matrix(m).list))}
  translate(x=0,y=0){return new Matrix(by(this.list,[1,0,0,1,x,y]))}
  scale(x=1,y=x){return new Matrix(by(this.list,[x,0,0,y,0,0]))}
  rotate(a=0){const r=a*Math.PI/180;return new Matrix(by(this.list,[Math.cos(r),Math.sin(r),-Math.sin(r),Math.cos(r),0,0]))}
  translateSelf(x,y){return Object.assign(this,this.translate(x,y))}
  scaleSelf(x,y){return Object.assign(this,this.scale(x,y))}
  rotateSelf(a){return Object.assign(this,this.rotate(a))}
  multiplySelf(m){return Object.assign(this,this.multiply(m))}
  inverse(){const {a,b,c,d,e,f}=this,n=a*d-b*c||1e-12;return new Matrix([d/n,-b/n,-c/n,a/n,(c*f-d*e)/n,(b*e-a*f)/n])}
  invertSelf(){return Object.assign(this,this.inverse())}
  transformPoint({x=0,y=0}={}){return {x:this.a*x+this.c*y+this.e,y:this.b*x+this.d*y+this.f,z:0,w:1}}
}
const none=()=>{}
class Path{constructor(d){this.d=d}}
for(const k of ['moveTo','lineTo','arc','arcTo','ellipse','rect','roundRect','closePath','quadraticCurveTo','bezierCurveTo','addPath'])Path.prototype[k]=none

// Chrome's way with picture files (near.ts) goes through the prototype, as in a browser.
class Pen{drawImage(...what){this.lay(...what)}}
function pen(el,options){
  const fresh=()=>({globalAlpha:1,globalCompositeOperation:'source-over',imageSmoothingEnabled:true,imageSmoothingQuality:'low',fillStyle:'#000000',strokeStyle:'#000000',lineWidth:1,lineCap:'butt',lineJoin:'miter',lineDashOffset:0,miterLimit:10,font:'10px sans-serif',textAlign:'start',textBaseline:'alphabetic',filter:'none',shadowBlur:0,shadowColor:'#0000',shadowOffsetX:0,shadowOffsetY:0,letterSpacing:'0px',direction:'ltr',fontKerning:'auto',m:[1,0,0,1,0,0],clipped:false})
  let state=fresh(),kept=[]
  // Does this rectangle reach across the whole canvas?
  const covers=(x,y,w,h)=>{
    if(state.clipped)return false
    // The four corners of the canvas, seen from the rectangle.
    const [a,b,c,d,e,f]=state.m,n=a*d-b*c
    if(!n)return false
    if(w<0){x+=w;w=-w}
    if(h<0){y+=h;h=-h}
    const near=.51/Math.sqrt(Math.abs(n))
    return [[0,0],[el.width,0],[0,el.height],[el.width,el.height]].every(([X,Y])=>{
      const u=(d*(X-e)-c*(Y-f))/n,v=(a*(Y-f)-b*(X-e))/n
      return u>=x-near&&u<=x+w+near&&v>=y-near&&v<=y+h+near
    })
  }
  const wash=()=>{el.era=now}
  // This one takes away all that was there before, wherever it draws.
  const copies=()=>{if(state.globalCompositeOperation==='copy'&&!state.clipped)wash();el.drawn=now}
  const solid=()=>state.globalCompositeOperation==='copy'||state.globalCompositeOperation==='source-over'&&state.globalAlpha>.999
  const ink=k=>check(state[k]?.picture,'a pattern of')
  // In Safari a canvas that lives through the stop draws shadows and soft pictures differently
  // from then on, until its width really changes. The same width once more isn't enough.
  const act=(what,k,...at)=>{if(el.settled!==now)fault('drawn on with its settings lost',el);if(acts)note(what,...at,...state.m,state.globalAlpha,state.globalCompositeOperation,state.filter,typeof state[k]==='string'?state[k]:'')}
  const own=Object.assign(Object.create(Pen.prototype),{
    canvas:el,getContextAttributes:()=>({willReadFrequently:!!options?.willReadFrequently}),reset(){state=fresh();kept=[]},
    save(){kept.push({...state})},restore(){state=kept.pop()??state},
    translate(x,y){state.m=by(state.m,[1,0,0,1,x,y])},scale(x,y){state.m=by(state.m,[x,0,0,y,0,0])},
    rotate(a){state.m=by(state.m,[Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0])},
    transform(...m){state.m=by(state.m,m)},setTransform(...m){state.m=m.length>1?m:m[0]?new Matrix(m[0]).list:[1,0,0,1,0,0]},
    resetTransform(){state.m=[1,0,0,1,0,0]},getTransform:()=>new Matrix(state.m),
    clip(){state.clipped=true},
    clearRect(...at){if(covers(...at))wash()},
    fillRect(...at){ink('fillStyle');act('fillRect','fillStyle',...at);copies();if(solid()&&covers(...at))wash()},
    fill(){ink('fillStyle');act('fill','fillStyle');copies()},stroke(){ink('strokeStyle');act('stroke','strokeStyle')},
    fillText(...at){ink('fillStyle');act('fillText','fillStyle',...at)},strokeText(...at){ink('strokeStyle');act('strokeText','strokeStyle',...at)},strokeRect(...at){ink('strokeStyle');act('strokeRect','strokeStyle',...at)},
    lay(im,...at){
      if(!im)throw TypeError('drawImage of '+im)
      if(im!==el)check(im,'drawn from')
      act('drawImage '+(acts?named(im):''),'',...at)
      copies()
      const [x,y,w=im.naturalWidth??im.width,h=im.naturalHeight??im.height]=at.length>4?at.slice(4):at
      if(solid()&&covers(x,y,w,h))wash()
    },
    getImageData(x,y,w,h){check(el,'read back');w=Math.abs(w)|0;h=Math.abs(h)|0;const data=new Uint8ClampedArray(w*h*4);new Uint32Array(data.buffer).fill(0xffd2be96);return {width:w,height:h,data}},
    createImageData(w,h){if(typeof w==='object')({width:w,height:h}=w);return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}},
    putImageData(data,x,y){if(x<=0&&y<=0&&data.width+x>=el.width&&data.height+y>=el.height)wash()},
    measureText:s=>{const n=String(s).length*(parseFloat(/([\d.]+)px/.exec(state.font)?.[1])||10)*.55;return {width:n,actualBoundingBoxLeft:0,actualBoundingBoxRight:n,actualBoundingBoxAscent:n*.1,actualBoundingBoxDescent:n*.02,fontBoundingBoxAscent:8,fontBoundingBoxDescent:2}},
    createPattern:im=>{check(im,'a pattern of');return {picture:im,setTransform:none}},
    isPointInPath:()=>false,isPointInStroke:()=>false,getLineDash:()=>[],isContextLost:()=>false
  })
  for(const k of ['createLinearGradient','createRadialGradient','createConicGradient'])own[k]=()=>({addColorStop:none})
  for(const k of ['beginPath','setLineDash',...Object.getOwnPropertyNames(Path.prototype).filter(k=>k!=='constructor')])own[k]=none
  // As in a browser: whoever puts a function of its own here and deletes it gets the first one back.
  return new Proxy(Object.create(own),{get:(o,k)=>k in o?o[k]:state[k],set:(o,k,v)=>{(k in own?o:state)[k]=v;return true},has:(o,k)=>k in o||k in state})
}

// The numbers of WebGL that three.js knows by heart. All others only have to differ.
const numbers={FLOAT:0x1406,FLOAT_VEC2:0x8b50,FLOAT_VEC3:0x8b51,FLOAT_VEC4:0x8b52,INT:0x1404,INT_VEC2:0x8b53,INT_VEC3:0x8b54,INT_VEC4:0x8b55,BOOL:0x8b56,FLOAT_MAT2:0x8b5a,FLOAT_MAT3:0x8b5b,FLOAT_MAT4:0x8b5c,SAMPLER_2D:0x8b5e,SAMPLER_3D:0x8b5f,SAMPLER_CUBE:0x8b60,SAMPLER_2D_SHADOW:0x8b62,SAMPLER_2D_ARRAY:0x8dc1,UNSIGNED_INT:0x1405,TEXTURE0:0x84c0,NO_ERROR:0,ZERO:0,ONE:1,TEXTURE_CUBE_MAP_POSITIVE_X:0x8515,COLOR_ATTACHMENT0:0x8ce0,TRIANGLES:4,LINES:1,POINTS:0}
let next=0x20000
const number=k=>numbers[k]??=next++
const kinds={float:'FLOAT',vec2:'FLOAT_VEC2',vec3:'FLOAT_VEC3',vec4:'FLOAT_VEC4',int:'INT',ivec2:'INT_VEC2',ivec3:'INT_VEC3',ivec4:'INT_VEC4',bool:'BOOL',uint:'UNSIGNED_INT',mat2:'FLOAT_MAT2',mat3:'FLOAT_MAT3',mat4:'FLOAT_MAT4',sampler2D:'SAMPLER_2D',sampler3D:'SAMPLER_3D',samplerCube:'SAMPLER_CUBE',sampler2DShadow:'SAMPLER_2D_SHADOW',sampler2DArray:'SAMPLER_2D_ARRAY'}
const declared=(source,word)=>{
  const list=new Map(),size=n=>n===undefined?1:Number(n)||Number(new RegExp('#define\\s+'+n+'\\s+(\\d+)').exec(source)?.[1])||4
  source=source.replace(/\/\*[^]*?\*\/|\/\/.*/g,'')
  for(const [,type,names] of source.matchAll(new RegExp('\\b'+word+'\\s+(?:(?:highp|mediump|lowp|flat)\\s+)*(\\w+)\\s+([^;]+);','g')))if(kinds[type])
    for(const one of names.split(',')){const [,name,many]=/^\s*(\w+)\s*(?:\[\s*(\w+)\s*\])?/.exec(one)??[];if(name)list.set(name,{name:many?name+'[0]':name,type:number(kinds[type]),size:size(many)})}
  return [...list.values()]
}
const looks=new Map([['2D','2D'],['3D','3D'],['CUBE','CUBE_MAP'],['2D_SHADOW','2D'],['2D_ARRAY','2D_ARRAY']].map(([s,t])=>[number('SAMPLER_'+s),number('TEXTURE_'+t)]))
function card(el,options){
  const gl={canvas:el,drawingBufferColorSpace:'srgb',unpackColorSpace:'srgb'}
  Object.defineProperties(gl,{drawingBufferWidth:{get:()=>el.width},drawingBufferHeight:{get:()=>el.height}})
  const make=kind=>()=>({kind,era:now,made:here(),filled:false})
  // Something from before the stop is no longer there.
  const alive=(o,how)=>{if(o&&o.era!==now)fault('on the card, from before: '+how,o);return o}
  let unit=0,target=null,program=null,reading=null
  const units=new Map()
  const at=t=>units.get(unit+':'+t)
  const fill=(t,source)=>{const x=at(t);if(x){x.filled=true;x.of=empty(source)?source:undefined}}
  const drawn=(...a)=>{
    note('3D',...a,program?.uniforms?.length,el.width,el.height)
    // Only what the program looks at counts: many a texture is bound to be filled. And one that
    // was never drawn on is as empty on a new canvas. On one that came back, somebody misses it.
    for(const {name,type,size} of program?.uniforms??[]){
      const kind=looks.get(type);if(!kind)continue
      const set=program.set?.get(name)??[0]
      for(let i=0;i<Math.min(size,set.length);i++){
        const t=units.get(set[i]+':'+kind)
        if(t?.of)fault('a texture of',t.of);else if(el.again&&t&&!t.filled&&!(target?.on??[]).includes(t))fault('an empty texture',t)
      }
    }
    if(target)for(const t of target.on??[])t.filled=true
    else if(!el.dead)el.era=now
  }
  for(const k of ['Texture','Buffer','Framebuffer','Renderbuffer','Program','Shader','VertexArray','Sampler','Query','TransformFeedback'])gl['create'+k]=make(k)
  Object.assign(gl,{
    getContextAttributes:()=>({alpha:true,antialias:false,depth:true,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:false,...options}),
    isContextLost:()=>!!el.dead,getSupportedExtensions:()=>[],
    // Whoever gives a context back never hears of it again.
    getExtension:name=>/multisampled_render_to_texture/i.test(name)?null:name==='WEBGL_lose_context'?{loseContext(){el.dead=true;heard.delete(el)},restoreContext:none}:new Proxy({},{get:(_,k)=>typeof k==='string'&&/^[A-Z_\d]+$/.test(k)?number(k):()=>null}),
    getParameter(k){
      if(k===number('VERSION'))return 'WebGL 2.0'
      if(k===number('SHADING_LANGUAGE_VERSION'))return 'WebGL GLSL ES 3.00'
      if(k===number('SCISSOR_BOX')||k===number('VIEWPORT'))return [0,0,el.width,el.height]
      if(k===number('MAX_SAMPLES'))return 4
      if(k===number('FRAMEBUFFER_BINDING'))return target
      if(['MAX_TEXTURE_IMAGE_UNITS','MAX_VERTEX_TEXTURE_IMAGE_UNITS'].some(n=>k===number(n)))return 16
      return 4096
    },
    getShaderPrecisionFormat:()=>({precision:23,rangeMin:127,rangeMax:127}),
    getError:()=>0,checkFramebufferStatus:()=>number('FRAMEBUFFER_COMPLETE'),
    shaderSource(s,text){s.source=text},getShaderParameter:()=>true,getShaderInfoLog:()=>'',getShaderSource:s=>s.source,
    attachShader(p,s){(p.shaders??=[]).push(s)},getAttachedShaders:p=>p.shaders,
    linkProgram(p){
      const all=p.shaders.map(s=>s.source).join('\n')
      p.uniforms=declared(all,'uniform');p.attributes=declared(p.shaders[0].source,'(?:attribute|in)')
    },
    getProgramParameter:(p,k)=>k===number('ACTIVE_UNIFORMS')?p.uniforms?.length??0:k===number('ACTIVE_ATTRIBUTES')?p.attributes?.length??0:k===number('ACTIVE_UNIFORM_BLOCKS')?0:true,
    getProgramInfoLog:()=>'',getActiveUniform:(p,i)=>p.uniforms[i],getActiveAttrib:(p,i)=>p.attributes[i],
    getUniformLocation:(p,name)=>({p,name,era:now}),getAttribLocation:(p,name)=>p.attributes?.findIndex(a=>a.name===name)??-1,
    uniform1i(at,v){if(at)(at.p.set??=new Map()).set(at.name,[v])},uniform1iv(at,v){if(at)(at.p.set??=new Map()).set(at.name,[...v])},
    useProgram(p){program=alive(p,'useProgram')},
    activeTexture(n){unit=n-number('TEXTURE0')},
    bindTexture(t,x){units.set(unit+':'+t,alive(x,'bindTexture'))},
    bindBuffer(_,b){alive(b,'bindBuffer')},bindVertexArray(v){alive(v,'bindVertexArray')},bindSampler(_,s){alive(s,'bindSampler')},
    bindFramebuffer(which,f){alive(f,'bindFramebuffer');if(which!==number('READ_FRAMEBUFFER'))target=f;if(which!==number('DRAW_FRAMEBUFFER'))reading=f},
    bindRenderbuffer(_,r){alive(r,'bindRenderbuffer')},
    framebufferTexture2D(_,__,___,t){if(target&&t)(target.on??=[]).push(t)},framebufferTextureLayer(_,__,t){if(target&&t)(target.on??=[]).push(t)},
    framebufferRenderbuffer:none,
    texImage2D(t,...a){fill(t.valueOf()>=numbers.TEXTURE_CUBE_MAP_POSITIVE_X&&t<numbers.TEXTURE_CUBE_MAP_POSITIVE_X+6?number('TEXTURE_CUBE_MAP'):t,a.at(-1));if(a.at(-1)==null){const x=at(t);if(x)x.filled=false}},
    texSubImage2D(t,...a){fill(t>=numbers.TEXTURE_CUBE_MAP_POSITIVE_X&&t<numbers.TEXTURE_CUBE_MAP_POSITIVE_X+6?number('TEXTURE_CUBE_MAP'):t,a.at(-1))},
    texImage3D(t,...a){fill(t,a.at(-1))},texSubImage3D(t,...a){fill(t,a.at(-1))},compressedTexImage2D(t){fill(t)},copyTexSubImage2D(t){fill(t)},copyTexImage2D(t){fill(t)},
    blitFramebuffer(){if(target)for(const t of target.on??[])t.filled=true;else el.era=now},
    clear(){if(!target)el.era=now;else for(const t of target.on??[])t.filled=true},
    drawArrays:drawn,drawElements:drawn,drawArraysInstanced:drawn,drawElementsInstanced:drawn,drawRangeElements:drawn,
    fenceSync:()=>({}),clientWaitSync:()=>number('CONDITION_SATISFIED'),getSyncParameter:()=>number('SIGNALED'),
    readPixels(...a){a.at(-1)?.fill?.(0)}
  })
  return new Proxy(Object.create(gl),{get:(o,k)=>k in o?o[k]:typeof k==='string'&&/^[A-Z][A-Z_\d]*$/.test(k)?number(k):none,has:(o,k)=>true,set:(o,k,v)=>{o[k]=v;return true}})
}

class Target{
  constructor(){Object.defineProperty(this,'ears',{value:{}})}
  addEventListener(kind,f,o){(this.ears[kind]??=[]).push({f,once:!!o?.once})}
  removeEventListener(kind,f){this.ears[kind]=(this.ears[kind]??[]).filter(e=>e.f!==f)}
  dispatchEvent(e){
    e.preventDefault??=none
    for(const one of [...this.ears[e.type]??[]]){if(one.once)this.removeEventListener(e.type,one.f);(one.f.handleEvent??one.f).call(this,e)}
    return true
  }
}
class Element extends Target{
  style=new Proxy({setProperty:none,removeProperty:none},{get:(o,k)=>o[k]??'',set:(o,k,v)=>{o[k]=v;return true}});dataset={};children=[];hidden=false
  classList={add:none,remove:none,toggle:none,contains:()=>false}
  toggleAttribute(){} setAttribute(){} getAttribute(){return null} removeAttribute(){} append(...n){this.children.push(...n)} appendChild(n){this.children.push(n);return n} after(){} before(){} remove(){} replaceChildren(){}
  querySelector(){return null} querySelectorAll(){return []} getBoundingClientRect(){return {left:0,top:0,width:this.width??0,height:this.height??0,right:0,bottom:0,x:0,y:0}} getRootNode(){return document}
}
export class Canvas extends Element{
  constructor(width=300,height=150){
    super()
    count.canvases++
    const size={width,height}
    this.era=this.settled=now;this.made=here()
    for(const side of ['width','height'])Object.defineProperty(this,side,{enumerable:true,get:()=>size[side],set(v){v=Math.max(0,Math.floor(Number(v)||0));if(v!==size[side])this.settled=now;size[side]=v;this.era=now;this.pen?.reset?.()}})
  }
  getContext(kind,options){
    if(this.kind&&this.kind!==kind)return null
    if(!this.kind){this.kind=kind;this.settled=now;if(kind!=='2d')heard.add(this)}
    return this.pen??=kind==='2d'?pen(this,options):card(this,options)
  }
  transferToImageBitmap(){check(this,'a bitmap of');return new Bitmap(this.width,this.height)}
  toDataURL(){return 'data:,'} toBlob(f){f(new Blob([]))}
}
class Bitmap{
  constructor(width,height,of){Object.assign(this,{width,height,era:now,made:here(),address:of?.address})}
  close(){this.width=this.height=0}
}
// The graphics process ends, and the next one is there. As in a browser, a context only
// comes back if somebody has asked for it. They come one after the other: `between` may play
// something after all but the first canvas that listened, and that one is the last then.
export function stop(between){
  now++;count.stops++
  const all=[...heard].filter(el=>!el.dead)
  for(const el of all){el.dead=true;el.dispatchEvent({type:'webglcontextlost',preventDefault(){el.dead=false;el.again=true}})}
  const back=all.filter(el=>!el.dead),first=between&&back.shift(),come=el=>el.dispatchEvent({type:'webglcontextrestored'})
  back.forEach(come)
  if(between){between();if(first)come(first)}
}
export const during=when=>{fault.when=when}
// A look at everything that is noted from now on.
export const faulty=()=>{const all=[...faults.values()];faults.clear();return all}
// Until every picture file that was asked for is there.
const coming=new Set
export async function arrived(){while(coming.size)await Promise.allSettled(coming)}
// `size` tells how large the picture of an address is.
export function browser(size,{search='',vendor='',meta={}}={}){
  class Picture extends Element{
    complete=false;naturalWidth=0;naturalHeight=0
    get width(){return this.naturalWidth} get height(){return this.naturalHeight}
    get src(){return this.address??''} set src(s){this.address=this.currentSrc=s;this.complete=false;this.ready=Promise.resolve(size(s)).then(([w,h])=>{this.naturalWidth=w;this.naturalHeight=h;this.complete=true;this.dispatchEvent({type:'load'});this.onload?.()});const own=this.ready.finally(()=>coming.delete(own));own.catch(none);coming.add(own)}
    async decode(){await this.ready}
  }
  const page=new Element()
  Object.assign(page,{baseURI:'http://film/',hidden:false,visibilityState:'visible',body:new Element(),head:new Element(),documentElement:new Element(),activeElement:null,
    createElement:name=>name==='canvas'?new Canvas():name==='img'?new Picture():Object.assign(new Element(),{tagName:name.toUpperCase(),play:async()=>{},pause:none,load:none,canPlayType:()=>'',currentTime:0,readyState:0,videoWidth:0,videoHeight:0}),
    createElementNS:(_,name)=>page.createElement(name),createTextNode:()=>new Element(),getElementById:()=>null,
    fonts:Object.assign(new Target(),{status:'loaded',ready:Promise.resolve(),load:async()=>[],check:()=>true,add:none})})
  page.querySelector=s=>{const name=/^meta\[name="([^"]+)"\]$/.exec(s)?.[1];return name in meta?{content:meta[name]}:null}
  const known={document:page,location:{search,hash:'',href:'http://film/',origin:'http://film'},Path2D:Path,DOMMatrix:Matrix,DOMPoint:class{constructor(x=0,y=0){this.x=x;this.y=y}},
    HTMLCanvasElement:Canvas,HTMLImageElement:Picture,HTMLVideoElement:class{},HTMLElement:Element,Image:Picture,ImageBitmap:Bitmap,OffscreenCanvas:Canvas,ImageData:class{constructor(data,w,h){if(typeof data==='number')[data,w,h]=[new Uint8ClampedArray(data*w*4),data,w];Object.assign(this,{data,width:w,height:h??data.length/4/w})}},
    CanvasRenderingContext2D:Pen,
    createImageBitmap:async(im,x,y,w,h)=>{
      check(im,'a bitmap of')
      if(im instanceof Blob){const [W,H]=await size(im);return new Bitmap(W,H,im)}
      return typeof x==='number'?new Bitmap(w,h,im):new Bitmap(x?.resizeWidth??im.naturalWidth??im.width,x?.resizeHeight??im.naturalHeight??im.height,im)},
    innerWidth:1280,innerHeight:720,devicePixelRatio:1,matchMedia:()=>Object.assign(new Target(),{matches:false}),requestAnimationFrame:f=>setTimeout(()=>f(performance.now()),1),cancelAnimationFrame:clearTimeout,
    getComputedStyle:()=>({getPropertyValue:()=>''}),ResizeObserver:class{observe(){} disconnect(){} unobserve(){}},self:globalThis}
  for(const [k,v] of Object.entries(known))Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true})
  Object.defineProperty(globalThis,'navigator',{value:{vendor,userAgent:'',hardwareConcurrency:4},configurable:true})
  Object.defineProperty(globalThis,'window',{value:globalThis,configurable:true})
  const w=new Target();for(const k of ['addEventListener','removeEventListener','dispatchEvent'])globalThis[k]=w[k].bind(w)
}
// A canvas that writes down each mark: which path or picture, through which matrix, how wide and in what colour.
export function written(width,height){
  const c=new Canvas(width,height).getContext('2d'),marks=[]
  for(const how of ['fill','stroke','fillRect','drawImage']){
    const draw=c[how]
    c[how]=(...at)=>{marks.push({how,at,m:c.getTransform().list,color:how==='stroke'?c.strokeStyle:c.fillStyle,width:c.lineWidth,cap:c.lineCap,alpha:c.globalAlpha,mode:c.globalCompositeOperation,clipped:!!c.clipped});draw.call(c,...at)}
  }
  return {c,marks}
}
export const forever=el=>Object.assign(el,{forever:true})
