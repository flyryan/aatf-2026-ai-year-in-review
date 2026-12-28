// One picture of the film, call for call. The film draws the paused moment once more while every
// call to a canvas is written down here. The list is then played on canvases of our own, as far as
// somebody wants to see it. The film's own code never runs again for that, and none of it knows.
//
// A canvas the film paints on in between (a layer) has a twin here, so that the picture on the
// screen is left alone. WebGL has no twins: a context keeps its programs, buffers and textures to
// itself. Its calls are repeated where they were made, on the film's own canvas, and the last
// repeat is always the whole of it.
import {type Settings,settingsOf} from './settings.ts'
type C2=CanvasRenderingContext2D
type GL=WebGL2RenderingContext
type Fn=(...a:unknown[])=>unknown

// What a call does.
export const State=0,Paint=1,Size=2,Card=3,CardDraw=4,CardClear=5,CardFeed=6
export interface Call{
  kind:number
  // Whose canvas, by number.
  on:number
  name:string
  fn:Fn
  args:unknown[]
  // The number of the canvas that is drawn from, if the film painted on it in this same picture,
  // and how many points of the canvas it covers there.
  from:number
  covers?:number
}
export interface Sheet{
  canvas:HTMLCanvasElement|OffscreenCanvas
  c?:C2
  gl?:GL
  // What the context was set to before the first call.
  set?:Settings
  // What was on it before the first call.
  before?:HTMLCanvasElement
  settings?:Record<string,unknown>
  matrix?:DOMMatrix
  dash?:number[]
}
export interface Tape{calls:Call[],sheets:Sheet[],root:number,seconds:number}

const paints=new Set(['fill','stroke','fillRect','strokeRect','clearRect','fillText','strokeText','drawImage','putImageData'])
const asks=/^(get|is|measure|create|check|read|drawFocus|scrollPath|finish|flush|fenceSync|clientWait|waitSync|makeXR|validate)/
const draws=new Set(['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements'])
const clears=new Set(['clear','clearBufferfv','clearBufferiv','clearBufferuiv','clearBufferfi'])
// These did their work for good when the film called them.
const once=/^(create|delete|shaderSource|compileShader|attachShader|detachShader|linkProgram|bindAttribLocation|texStorage|renderbufferStorage|beginQuery|endQuery|invalidate)/
export const settings=['globalAlpha','globalCompositeOperation','imageSmoothingEnabled','imageSmoothingQuality','fillStyle','strokeStyle',
  'lineWidth','lineCap','lineJoin','miterLimit','lineDashOffset','shadowBlur','shadowColor','shadowOffsetX','shadowOffsetY',
  'font','textAlign','textBaseline','direction','letterSpacing','wordSpacing','fontKerning','fontStretch','fontVariantCaps','textRendering'] as const

// Numbers that the film may write over in its next call.
function held(v:unknown):unknown{
  if(ArrayBuffer.isView(v))return v instanceof DataView?v:(v as Float32Array).slice()
  if(typeof Path2D!=='undefined'&&v instanceof Path2D)return new Path2D(v)
  if(typeof ImageData!=='undefined'&&v instanceof ImageData)return new ImageData(new Uint8ClampedArray(v.data),v.width,v.height)
  if(typeof DOMMatrixReadOnly!=='undefined'&&v instanceof DOMMatrixReadOnly)return DOMMatrix.fromMatrix(v)
  if(Array.isArray(v))return v.slice()
  return v
}
const dom=(v:unknown)=>v instanceof HTMLElement||typeof ImageBitmap!=='undefined'&&v instanceof ImageBitmap||typeof OffscreenCanvas!=='undefined'&&v instanceof OffscreenCanvas||typeof ImageData!=='undefined'&&v instanceof ImageData

// Whether a wipe takes everything off a canvas.
export function wipes({a,b,c,d,e,f}:DOMMatrix,[x,y,w,h]:number[],{width,height}:{width:number,height:number}){
  return !b&&!c&&a>0&&d>0&&a*x+e<=.01&&d*y+f<=.01&&a*(x+w)+e>=width-.01&&d*(y+h)+f>=height-.01
}
// What the film made for this picture alone and threw away again can't be asked for once more. Nor
// can what it did with it: without it, that would hit whatever is there instead.
export function without(calls:Call[],gone:Set<unknown>){
  if(!gone.size)return calls
  const missing=new Map<string,boolean>()
  return calls.filter(({on,name,args,kind})=>{
    const lost=args.some(a=>typeof a==='object'&&a!==null&&gone.has(a)),is=(what:string)=>missing.get(on+what)
    if(name==='bindFramebuffer'){if(args[0]!==36008)missing.set(on+'frame',lost);if(args[0]!==36009)missing.set(on+'from',lost)}
    else if(name==='bindTexture')missing.set(on+'texture',lost)
    else if(name==='bindRenderbuffer')missing.set(on+'store',lost)
    else if(name==='useProgram')missing.set(on+'program',lost)
    if(lost)return false
    if((kind===CardDraw||kind===CardClear||/^(framebuffer|drawBuffers|blitFramebuffer)/.test(name))&&is('frame'))return false
    if(/^(readBuffer|blitFramebuffer|copyTex)/.test(name)&&is('from'))return false
    if(/^((compressed)?[tT]ex|generateMipmap|copyTex)/.test(name)&&is('texture'))return false
    return !((kind===CardDraw||name.startsWith('uniform'))&&is('program'))
  })
}

// `draw` lets the film draw the moment. `root` is the canvas that is seen.
export function record(root:HTMLCanvasElement,draw:()=>void):Tape{
  const calls:Call[]=[],sheets:Sheet[]=[],known=new Map<unknown,number>(),undo:(()=>void)[]=[],gone=new Set<unknown>()
  let quiet=false,seconds=0
  const plain=<T>(work:()=>T)=>{const was=quiet;quiet=true;try{return work()}finally{quiet=was}}
  function sheet(canvas:HTMLCanvasElement|OffscreenCanvas,ctx:unknown,first:string,args:unknown[]):number{
    let i=known.get(canvas)
    if(i!==undefined)return i
    known.set(canvas,i=sheets.length)
    const s:Sheet={canvas}
    sheets.push(s)
    if(!('createLinearGradient' in (ctx as object))){const gl=s.gl=ctx as GL;s.set=plain(()=>settingsOf(gl));return i}
    const c=s.c=ctx as C2
    plain(()=>{
      const all=c as unknown as Record<string,unknown>
      s.settings=Object.fromEntries(settings.filter(k=>k in all).map(k=>[k,all[k]]))
      s.matrix=c.getTransform();s.dash=c.getLineDash()
      const wiped=first==='clearRect'&&wipes(s.matrix,args as number[],canvas)
      if(canvas===root||first==='size'||wiped||!canvas.width||!canvas.height)return
      s.before=document.createElement('canvas')
      s.before.width=canvas.width;s.before.height=canvas.height
      s.before.getContext('2d')!.drawImage(canvas as HTMLCanvasElement,0,0)
    })
    return i
  }
  function wrap(proto:object,name:string,how:(was:PropertyDescriptor)=>PropertyDescriptor){
    const was=Object.getOwnPropertyDescriptor(proto,name)!
    if(!was.configurable)return
    Object.defineProperty(proto,name,{...was,...how(was)})
    undo.push(()=>Object.defineProperty(proto,name,was))
  }
  function flat(proto:object){
    for(const [name,was] of Object.entries(Object.getOwnPropertyDescriptors(proto))){
      if(was.set)wrap(proto,name,()=>({set(this:C2,v:unknown){
        if(quiet)return was.set!.call(this,v)
        calls.push({kind:State,on:sheet(this.canvas,this,name,[v]),name,fn:was.set as Fn,args:[v],from:-1})
        was.set!.call(this,v)
      }}))
      else if(typeof was.value==='function'&&name!=='constructor'&&!asks.test(name))wrap(proto,name,()=>({value(this:C2,...args:unknown[]){
        if(quiet)return was.value.apply(this,args)
        const on=sheet(this.canvas,this,name,args),source=name==='drawImage'?known.get(args[0])??-1:-1
        const call:Call={kind:paints.has(name)?Paint:State,on,name,fn:was.value,args:args.map(held),from:source}
        if(source>=0)call.covers=plain(()=>{
          const {a,b,c,d}=this.getTransform(),{canvas}=sheets[source],n=args as number[],[w,h]=args.length>5?[n[7],n[8]]:args.length>3?[n[3],n[4]]:[canvas.width,canvas.height]
          return Math.abs(w*h*(a*d-b*c))
        })
        calls.push(call)
        return was.value.apply(this,args)
      }}))
    }
  }
  function card(proto:object){
    for(const [name,was] of Object.entries(Object.getOwnPropertyDescriptors(proto))){
      if(typeof was.value!=='function'||name==='constructor')continue
      if(asks.test(name)||once.test(name)&&!name.startsWith('delete'))continue
      wrap(proto,name,()=>({value(this:GL,...args:unknown[]){
        if(quiet)return was.value.apply(this,args)
        if(name.startsWith('delete')){gone.add(args[0]);return was.value.apply(this,args)}
        const on=sheet(this.canvas,this,name,args)
        // A texture keeps what it was given. Only a layer that was painted for it may be sent again,
        // with less on it, and a texture without content was only made there.
        if(/^(compressed)?[tT]ex(Sub)?Image/.test(name)&&(args.some(dom)||args.at(-1)==null)){
          const from=args.map(a=>known.get(a)).find(i=>i!==undefined)
          if(from!==undefined)calls.push({kind:CardFeed,on,name,fn:was.value,args,from})
        }else calls.push({kind:draws.has(name)?CardDraw:clears.has(name)?CardClear:Card,on,name,fn:was.value,args:args.map(held),from:-1})
        return was.value.apply(this,args)
      }}))
    }
  }
  try{
    flat(CanvasRenderingContext2D.prototype)
    if(typeof OffscreenCanvasRenderingContext2D!=='undefined')flat(OffscreenCanvasRenderingContext2D.prototype)
    if(typeof WebGL2RenderingContext!=='undefined')card(WebGL2RenderingContext.prototype)
    if(typeof WebGLRenderingContext!=='undefined')card(WebGLRenderingContext.prototype)
    for(const side of ['width','height'])wrap(HTMLCanvasElement.prototype,side,was=>({set(this:HTMLCanvasElement,v:unknown){
      if(quiet)return was.set!.call(this,v)
      was.set!.call(this,v)
      // Nobody has painted on it yet: its first call finds the size, and nothing on it.
      const i=known.get(this)
      if(i!==undefined)calls.push({kind:Size,on:i,name:side,fn:was.set as Fn,args:[v],from:-1})
    }}))
    const began=performance.now()
    draw()
    seconds=(performance.now()-began)/1000
  }finally{for(const back of undo.reverse())back()}
  return {calls:without(calls,gone),sheets,root:known.get(root)??-1,seconds}
}
export type {C2,GL,Fn}
