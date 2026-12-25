import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'

// The magnifying glass over OpenAI's chip, June 24. A graphics card lays the glass, the chip and the light on its copper
// down in several passes, and their edges showed as thin lines in the glass, from rim to rim. The two empty points that
// make a pass cover the picture fall away under a clip, so the chip and its light are painted without the clip of the glass.

// A canvas that draws nothing and writes down, in order, what lands on it and whether a clip is on.
function canvas(width=1,height=1){
  const drawn=[],kept=[];let clips=0
  const c=new Proxy({globalAlpha:1,save(){kept.push(clips)},restore(){clips=kept.pop()??0},clip(){clips++},
    getImageData:()=>({data:new Uint8ClampedArray(4)}),measureText:()=>({width:10})},{
    get:(o,k)=>k in o?o[k]:/^create/.test(k)?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{o[k]=v;return true}})
  const el={width,height,getContext:()=>c};c.canvas=el
  for(const how of ['drawImage','fillRect','fill','stroke'])c[how]=(...at)=>{drawn.push({how,at,clips,mode:c.globalCompositeOperation,color:c.fillStyle})}
  return {c,drawn}
}
globalThis.Path2D=class{constructor(){for(const k of ['moveTo','lineTo','bezierCurveTo','quadraticCurveTo','closePath','ellipse','arc','rect','roundRect','addPath'])this[k]=()=>{}}}
globalThis.document={createElement:()=>canvas().c.canvas,querySelector:()=>null}
const hooks=registerHooks({load:(url,context,next)=>/\/src\/.*\.ts$/.test(url)?{format:'module',shortCircuit:true,
  source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'})}:next(url,context)})
const {chip,prepareChip}=await import('../src/june/silicon.ts')
hooks.deregister()
const picture=name=>({name,complete:true,width:1000,height:1000,naturalWidth:1000,naturalHeight:1000})
const all=new Map(),art=new Proxy({},{get:(_,name)=>name==='specimen'?{flare:picture('flare')}:all.get(name)??all.set(name,picture(name)).get(name)})
prepareChip(art.chip)
const shapes=[[886,1920],[1920,1080],[780,1688]]
const seen=(w,h,t)=>{const {c,drawn}=canvas(w,h);chip(c,w,h,t,false,art);return drawn}
// The next thing on the picture is the pair of points, in opposite corners, with nothing in them and under no clip.
const covered=(drawn,i,w,h)=>assert.deepEqual(drawn.slice(i+1,i+3).map(d=>[d.how,...d.at,d.clips,d.mode,d.color]),
  [['fillRect',0,0,1,1,0,'lighter','#00000001'],['fillRect',w-1,h-1,1,1,0,'lighter','#00000001']])

test('Behind the chip in the glass, the next drawing reaches across the picture',()=>{
  for(const [w,h] of shapes)for(const t of [82,84,86,89,91]){
    const drawn=seen(w,h,t),at=drawn.findIndex(d=>d.how==='drawImage'&&d.at[0]===art.chip)
    assert.ok(at>=0,'the chip is there');assert.equal(drawn[at].clips,0,'the chip needs no clip');covered(drawn,at,w,h)
  }
})
test('So it does behind each time the light runs over the copper',()=>{
  let times=0
  for(const [w,h] of shapes)for(const t of [84.5,86,88,89.5,91]){
    const drawn=seen(w,h,t)
    for(const [i,d] of drawn.entries())if(d.how==='drawImage'&&d.at[0]!==art.chip&&d.at.slice(1).join()==='-500,-500,1000,1000'){times++;covered(drawn,i,w,h)}
  }
  assert.ok(times>=30,times+' times')
})
test('And in front of the chip, where the clip of the glass ends',()=>{
  for(const [w,h] of shapes)for(const t of [82,88]){
    const drawn=seen(w,h,t),at=drawn.findIndex(d=>d.how==='drawImage'&&d.at[0]===art.chip)
    // The points behind the traces, then the five layers of the substrate, then the chip.
    const under=drawn.slice(0,at).findLastIndex(d=>d.clips)
    covered(drawn,under,w,h)
  }
})
