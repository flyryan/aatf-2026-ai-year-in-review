import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'

// At his keyboard Skunky's painted eye gives way to a drawn one before every blink. For a picture or two both are half
// there. At 0:23 every stroke was laid on half clear then, and the white of the eye shone through his pupil.

// A canvas that draws nothing and writes down what lands on it, and how clear it is.
function canvas(width=1,height=1){
  const drawn=[],kept=[];let alpha=1
  const c=new Proxy({save(){kept.push(alpha)},restore(){alpha=kept.pop()??1},getTransform:()=>({a:1.9,b:-.1,c:.1,d:1.9,e:30,f:-20})},{
    get:(o,k)=>k==='globalAlpha'?alpha:k in o?o[k]:/^create/.test(k)?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{if(k==='globalAlpha')alpha=v;else o[k]=v;return true}})
  const el={width,height,getContext:()=>c,addEventListener(){}};c.canvas=el
  for(const how of ['drawImage','fillRect','fill','stroke'])c[how]=(...at)=>{drawn.push({how,at,alpha,mode:c.globalCompositeOperation})}
  return {c,drawn}
}
globalThis.Path2D=class{constructor(){for(const k of ['moveTo','lineTo','bezierCurveTo','quadraticCurveTo','closePath','ellipse','arc','rect'])this[k]=()=>{}}}
const sheets=[]
globalThis.document={createElement:()=>{const one=canvas();sheets.push(one);return one.c.canvas}}
const hooks=registerHooks({load:(url,context,next)=>/\/src\/.*\.ts$/.test(url)?{format:'module',shortCircuit:true,
  source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'})}:next(url,context)})
const {watch}=await import('../src/may/typingFace.ts')
hooks.deregister()
const room={width:2048,height:2048},empty={width:2048,height:1152}

test('While his eye changes, it is laid over the painted one as a whole and never stroke by stroke',()=>{
  let half=0
  for(let t=0;t<11;t+=1/60){
    const {c,drawn}=canvas(1920,1080);watch(c,t,room,empty,0,undefined,0,0,[7.1])
    // His face, and the cold light over it at the end.
    const eye=drawn.slice(drawn.findIndex(d=>d.at[0]===room)+1).filter(d=>d.mode!=='lighter'&&d.alpha>0&&d.alpha<1)
    if(!eye.length)continue
    half++;assert.deepEqual(eye.map(d=>d.how),['drawImage'],'at '+t.toFixed(3))
    assert.ok(sheets.some(s=>s.c.canvas===eye[0].at[0]&&s.drawn.length&&s.drawn.every(d=>d.alpha===1)),'the sheet at '+t.toFixed(3))
    // The next drawing reaches across the picture: stage/whole.ts.
    assert.deepEqual(drawn.slice(-2).map(d=>[d.mode,...d.at]),[['lighter',0,0,1,1],['lighter',1919,1079,1,1]])
  }
  assert.ok(half>5&&half<30,half+' pictures');assert.ok(sheets.length<=1,'one sheet for all of them')
})
