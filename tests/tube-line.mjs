import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'

// The set with last year's article. The dark rim of its glass is the last thing on the tube, and a graphics card gives it
// a pass of its own, a little larger than the glass. The edge of that pass showed as a thin line above the glass at 0:24
// and below it at 0:26. So the two empty points that make the pass cover the picture have to come behind the rim.

// A canvas that draws nothing and writes down, in order, what lands on it and whether a clip is on.
function canvas(width=1,height=1){
  const drawn=[],kept=[];let clips=0
  const c=new Proxy({globalAlpha:1,save(){kept.push(clips)},restore(){clips=kept.pop()??0},clip(){clips++}},{
    get:(o,k)=>k in o?o[k]:/^create/.test(k)?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{o[k]=v;return true}})
  const el={width,height,getContext:()=>c};c.canvas=el
  for(const how of ['drawImage','fillRect','fill','stroke'])c[how]=(...at)=>{drawn.push({how,at,clips,mode:c.globalCompositeOperation,color:c.fillStyle})}
  return {c,drawn}
}
globalThis.Path2D=class{constructor(){for(const k of ['moveTo','lineTo','bezierCurveTo','quadraticCurveTo','closePath','ellipse','arc','rect'])this[k]=()=>{}}}
globalThis.document={createElement:()=>canvas().c.canvas,querySelector:()=>null}
const hooks=registerHooks({load:(url,context,next)=>/\/src\/.*\.ts$/.test(url)?{format:'module',shortCircuit:true,
  source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'})}:next(url,context)})
const {Tube}=await import('../src/previously/tube.ts'),{glass}=await import('../src/may/winter.ts')
hooks.deregister()

test('Behind the rim of the glass, the next drawing reaches across the picture',()=>{
  const page={tube:()=>({x:399,y:220,k:4,z:1}),page(){}}
  for(const [w,h] of [[1920,1080],[780,1688]])for(const [zoom,bow,focus] of [[1.8,1,0],[3.4,1,0],[6,.4,.5]]){
    const {c,drawn}=canvas(w,h),tube=new Tube(),all={left:0,right:1000,top:0,bottom:560}
    tube.draw(c,page,all,zoom,w,h,bow,focus,1)
    const rim=drawn.findLastIndex(d=>d.how==='stroke'&&d.at[0]===glass),points=drawn.slice(rim+1)
    assert.ok(rim>0,'the glass has its rim')
    assert.deepEqual(points.map(d=>[d.how,...d.at]),[['fillRect',0,0,1,1],['fillRect',w-1,h-1,1,1]])
    // Under a clip the card would keep to the clip, and the points must add nothing.
    for(const d of points)assert.deepEqual([d.clips,d.mode,d.color],[0,'lighter','#00000001'])
    // Out of sight the tube draws nothing at all.
    drawn.length=0;tube.draw(c,page,{...all,left:600},zoom,w,h,bow,focus,1);assert.equal(drawn.length,0)
  }
})
