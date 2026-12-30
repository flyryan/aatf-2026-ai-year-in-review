import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'

// Skunky's far arm is laid down in many strips of one picture, and then his paw comes from another sheet. There a
// graphics card ends its pass, which reaches as far as the strips, and on phones its edge showed as a thin line on the
// desk at 0:42, on his chest at 1:15 and on the ledge at 1:37. So the two empty points that make the pass cover the
// picture have to come behind the last trace on the forearm and before the paw.

// A canvas that draws nothing and writes down, in order, what lands on it and whether a clip is on.
function canvas(width=1,height=1){
  const drawn=[],kept=[];let clips=0
  const c=new Proxy({save(){kept.push(clips)},restore(){clips=kept.pop()??0},clip(){clips++},getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0})},{
    get:(o,k)=>k in o?o[k]:/^create/.test(k)?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{o[k]=v;return true}})
  const el={width,height,getContext:()=>c,addEventListener(){}};c.canvas=el
  for(const how of ['drawImage','fillRect','fill','stroke'])c[how]=(...at)=>{drawn.push({how,at,clips,mode:c.globalCompositeOperation,color:c.fillStyle})}
  return {c,drawn}
}
globalThis.Path2D=class{constructor(){for(const k of ['moveTo','lineTo','bezierCurveTo','quadraticCurveTo','closePath','ellipse','arc','rect'])this[k]=()=>{}}}
globalThis.document={createElement:()=>canvas().c.canvas,querySelector:()=>null}
const hooks=registerHooks({load:(url,context,next)=>/\/src\/(overture|stage)\/\w+\.ts$/.test(url)?{format:'module',shortCircuit:true,
  source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'})}:next(url,context)})
const {drawArm,resting}=await import('../src/overture/far-arm.ts'),{pose}=await import('../src/overture/studio.ts')
hooks.deregister()
const image={complete:true,width:1130,height:592,naturalWidth:1130,naturalHeight:592}

test('Behind the strips of his forearm, the next drawing reaches across the picture',()=>{
  for(const [w,h] of [[780,1688],[1920,1080]])for(const arm of [resting(0,0),resting(4,-2,1,.6)]){
    const {c,drawn}=canvas(w,h);drawArm(c,image,arm)
    const strips=drawn.filter(d=>d.how==='drawImage'&&d.at[0]===image).length,paw=drawn.findIndex(d=>d.how==='drawImage'&&d.at[0]!==image)
    assert.ok(strips>20&&paw>strips,'the paw follows the forearm')
    const points=drawn.slice(paw-2,paw)
    assert.deepEqual(points.map(d=>[d.how,...d.at]),[['fillRect',0,0,1,1],['fillRect',w-1,h-1,1,1]])
    // Under a clip the card would keep to the clip, and the points must add nothing.
    for(const d of points)assert.deepEqual([d.clips,d.mode,d.color],[0,'lighter','#00000001'])
  }
})

// As he bends over the page he breathes shallower. That used to begin in one frame, at 1:10.9, and end in one at 1:14.4.
test('His head never jolts, and he still breathes over the page',()=>{
  const at=t=>pose(t,false),still=[]
  for(let t=30;t<45;t+=1/60){
    const a=at(t),b=at(t+1/60)
    assert.ok(Math.hypot(b.headX-a.headX,b.headY-a.headY)<.8,'at '+t.toFixed(3)+': '+Math.hypot(b.headX-a.headX,b.headY-a.headY))
    if(t>39.7&&t<42.1)still.push(a.headY)
  }
  const deep=Math.max(...still)-Math.min(...still);assert.ok(deep>.8&&deep<1.3,'he breathes '+deep)
})
