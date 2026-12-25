import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'

// In Riemann's arcade Skunky turns his head. A graphics card lays his head and his eyes down in several passes, and
// around 23:21 their edges showed as thin lines, across his scarf and upright beside him. So the two empty points that
// make a pass cover the picture have to come behind his head and behind every part of each eye, outside of any clip.

// A canvas that draws nothing and writes down, in order, what lands on it and whether a clip is on.
function canvas(width=1,height=1){
  const drawn=[],kept=[];let clips=0
  const c=new Proxy({globalAlpha:1,lineCap:'butt',save(){kept.push([clips,c.lineCap])},restore(){[clips,c.lineCap]=kept.pop()??[0,'butt']},clip(){clips++}},{
    get:(o,k)=>k in o?o[k]:/^create/.test(k)?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{o[k]=v;return true}})
  const el={width,height,getContext:()=>c};c.canvas=el
  for(const how of ['drawImage','fillRect','fill','stroke'])c[how]=(...at)=>{drawn.push({how,at,clips,mode:c.globalCompositeOperation,color:c.fillStyle,cap:c.lineCap})}
  return {c,drawn}
}
globalThis.Path2D=class{constructor(){for(const k of ['moveTo','lineTo','bezierCurveTo','quadraticCurveTo','closePath','ellipse','arc','rect'])this[k]=()=>{}}}
globalThis.document={createElement:()=>canvas().c.canvas,querySelector:()=>null}
const hooks=registerHooks({load:(url,context,next)=>/\/src\/.*\.ts$/.test(url)?{format:'module',shortCircuit:true,
  source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'})}:next(url,context)})
const {closeup}=await import('../src/riemann/closeup.ts'),{view}=await import('../src/riemann/light.ts')
hooks.deregister()
const joy={width:801,height:801},cloister={width:1600,height:900}
const shapes=[[1920,1080],[1280,720],[1688,780],[780,1688]],times=[60.4,61.25,62,63.5]
const seen=(w,h,t)=>{const {c,drawn}=canvas(w,h);closeup(c,view(w,h),t,{joy,cloister});return drawn.slice(drawn.findLastIndex(d=>d.how==='drawImage'&&d.at[0]===joy)+1)}
const point=(d,x,y)=>d?.how==='fillRect'&&d.at.join()===[x,y,1,1].join()

test('Behind his head in the arcade, the next drawing reaches across the picture',()=>{
  for(const [w,h] of shapes)for(const t of times){
    const after=seen(w,h,t)
    assert.ok(point(after[0],0,0)&&point(after[1],w-1,h-1),`${w}x${h} at ${t}`)
    assert.ok(after.length>2,'the light in his eyes follows his head')
  }
})
// The iris, its rays in five lots, the pupil, the stars and the shine. In the near eye also the two trails and the two birds.
const parts=9+13
test('So it does behind each part of both eyes, outside of any clip',()=>{
  for(const [w,h] of shapes)for(const t of times){
    const after=seen(w,h,t).slice(0,-4),first=after.flatMap((d,i)=>point(d,0,0)?[i]:[])
    assert.equal(first.length,1+parts)
    // Under a clip the card would keep to the clip, and the points must add nothing.
    for(const i of first)for(const d of [after[i],after[i+1]])assert.deepEqual([d.clips,d.mode,d.color],[0,'lighter','#00000001'])
    for(const i of first)assert.ok(point(after[i+1],w-1,h-1))
    // Every part of an eye keeps to the eye.
    for(const [i,d] of after.entries())if(i>1&&!first.includes(i)&&!first.includes(i-1))assert.ok(d.clips>0)
  }
})
test('The rays in his eyes keep their round ends',()=>{
  const after=seen(1920,1080,62),rays=after.filter(d=>d.how==='stroke'&&!d.at.length)
  assert.ok(rays.length>=2*249);assert.ok(rays.every(d=>d.cap==='round'))
})
