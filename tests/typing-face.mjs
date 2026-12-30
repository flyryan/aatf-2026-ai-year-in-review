import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'

// At his keyboard Skunky's painted eye gives way to a drawn one before every blink. For a picture or two both are half
// there. At 0:23 every stroke was laid on half clear then, and the white of the eye shone through his pupil.
// His mouth does the same as he bends to the keys. It used to change from one picture to the next.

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

test('While his eye or mouth changes, it is laid over the painted one as a whole and never stroke by stroke',()=>{
  let half=0
  for(let t=0;t<11;t+=1/60){
    const {c,drawn}=canvas(1920,1080);watch(c,t,room,empty,0,undefined,0,0,[7.1])
    // His face, and the cold light over it at the end.
    const eye=drawn.slice(drawn.findIndex(d=>d.at[0]===room)+1).filter(d=>d.mode!=='lighter'&&d.alpha>0&&d.alpha<1)
    if(!eye.length)continue
    half++;assert.ok(eye.length<3&&eye.every(d=>d.how==='drawImage'),'at '+t.toFixed(3))
    assert.ok(sheets.some(s=>s.c.canvas===eye[0].at[0]&&s.drawn.length&&s.drawn.every(d=>d.alpha===1)),'the sheet at '+t.toFixed(3))
    // The next drawing reaches across the picture: stage/whole.ts.
    assert.deepEqual(drawn.slice(-2).map(d=>[d.mode,...d.at]),[['lighter',0,0,1,1],['lighter',1919,1079,1,1]])
  }
  assert.ok(half>5&&half<45,half+' pictures');assert.ok(sheets.length<=1,'one sheet for all of them')
})

test('His drawn mouth comes and goes over several pictures',()=>{
  // The dark of the mouth, on whichever canvas it lands, and how much of it reaches the picture.
  const seen=[]
  for(let t=.7;t<5;t+=1/60){
    const {c,drawn}=canvas(1920,1080),before=sheets[0]?.drawn.length??0
    watch(c,t,room,empty,0,undefined,0,0,[])
    const laid=drawn.filter(d=>d.how==='drawImage'&&sheets.some(s=>s.c.canvas===d.at[0])).map(d=>d.alpha)
    const strokes=drawn.length+(sheets[0]?.drawn.length??0)-before
    seen.push({t,laid,strokes})
  }
  const part=seen.filter(s=>s.laid.length)
  const coming=part.filter(s=>s.t<1.2),leaving=part.filter(s=>s.t>4.5)
  assert.ok(coming.length>=5,coming.length+' pictures as it comes');assert.ok(leaving.length>=5,leaving.length+' pictures as it leaves')
  const steps=coming.map(s=>Math.max(...s.laid))
  assert.ok(Math.min(...steps)<.2,'it starts faint: '+steps)
})
