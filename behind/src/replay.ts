// Reads a tape file, rebuilds what the film's own tape held, and hands it to the film's own Reel.
// Nothing else of the film is here: no clock, no scenes, no WebGL.
import {Reel} from '../../src/overture/drawing/reel.ts'
import type {Call,Tape} from '../../src/overture/drawing/tape.ts'

const kinds=new Set(['fill','stroke','fillRect','strokeRect','clearRect','fillText','strokeText','drawImage','putImageData'])
const proto=CanvasRenderingContext2D.prototype as any
const set=(name:string,of:object=proto)=>Object.getOwnPropertyDescriptor(of,name)!.set as Call['fn']
const canvas=(w:number,h:number)=>{const el=document.createElement('canvas');el.width=w;el.height=h;return el}

export async function load(at:string){
  const began=performance.now()
  const [file,list]=await Promise.all(['tape.json','pictures.json'].map(async f=>{const r=await fetch(at+f);if(!r.ok)throw Error(f+' '+r.status);return r.json()}))
  const pictures:HTMLImageElement[]=await Promise.all(list.map(async(p:{file:string})=>{const i=new Image();i.src=at+p.file;await i.decode();return i}))
  await Promise.all([...document.fonts].map(f=>f.load()))
  const loaded=performance.now()
  const any=canvas(1,1).getContext('2d')!,defaults=any as any
  const path=(ops:any[]):Path2D=>{
    const p=new Path2D(ops[0]?.[0]==='svg'?ops[0][1]:undefined) as any
    for(const [name,...a] of ops)if(name==='addPath')p.addPath(path(a[0]??[]),a[1]?new DOMMatrix(a[1]):undefined);else if(name!=='svg')p[name](...a)
    return p
  }
  const grads=file.grads.map(([name,a,stops]:any)=>{const g=(any as any)[name](...a);for(const s of stops)g.addColorStop(...s);return g})
  const paths=file.paths.map(path)
  const pats=file.pats.map(([i,how,m]:any)=>{const p=any.createPattern(pictures[i],how)!;if(m)p.setTransform(new DOMMatrix(m));return p})
  const sheets:Tape['sheets']=file.sheets.map((s:any)=>{
    const el=canvas(s.w,s.h),c=el.getContext('2d',{alpha:s.alpha})!
    const settings=Object.fromEntries(file.keys.map((k:string)=>[k,k in s.set?value(s.set[k]):defaults[k]]))
    let before:HTMLCanvasElement|undefined
    if(s.before!==undefined){before=canvas(s.w,s.h);before.getContext('2d')!.drawImage(pictures[s.before],0,0,s.w,s.h)}
    return {canvas:el,c,settings,matrix:new DOMMatrix(s.matrix),dash:s.dash,before}
  })
  function value(v:any):unknown{
    if(v===null||typeof v!=='object')return v
    if('s' in v)return sheets[v.s].canvas
    if('g' in v)return grads[v.g]
    if('p' in v)return paths[v.p]
    if('t' in v)return pats[v.t]
    if('i' in v)return pictures[v.i]
    if('m' in v)return new DOMMatrix(v.m)
    if('l' in v)return v.l
    throw Error('Unknown '+JSON.stringify(v))
  }
  const calls:Call[]=file.calls.map(([n,on,...a]:any[])=>{
    const size=n<0,name=file.names[size?-1-n:n],from=a[0]?.s??-1
    const own=Object.getOwnPropertyDescriptor(proto,name)
    return {kind:size?2:kinds.has(name)?1:0,on,name,fn:size?set(name,HTMLCanvasElement.prototype):own?.set??own?.value,args:a.map(value),from}
  })
  // Once through, as the film did it. Afterwards every layer stands as the film left it, and the
  // root is the finished picture, to hold the end of the drawing against.
  for(const {c,before,settings,matrix,dash} of sheets){if(before)c!.drawImage(before,0,0);Object.assign(c!,settings);c!.setTransform(matrix!);c!.setLineDash(dash!)}
  for(const call of calls){
    const {c}=sheets[call.on],n=call.args as number[]
    if(call.from>=0){const {a,b,c:x,d}=c!.getTransform(),{canvas:q}=sheets[call.from],[w,h]=n.length>5?[n[7],n[8]]:n.length>3?[n[3],n[4]]:[q.width,q.height];call.covers=Math.abs(w*h*(a*d-b*x))}
    call.fn.apply(call.kind===2?c!.canvas:c,call.args)
  }
  const once=canvas(file.w,file.h);once.getContext('2d')!.drawImage(sheets[file.root].canvas as HTMLCanvasElement,0,0)
  const played=performance.now()
  const view=document.getElementById('view') as HTMLCanvasElement
  const reel=new Reel({calls,sheets,root:file.root,seconds:0},view)
  for(const _ of reel.measure())await new Promise(requestAnimationFrame)
  return {reel,once,view,times:{load:loaded-began,once:played-loaded,measure:performance.now()-played}}
}
