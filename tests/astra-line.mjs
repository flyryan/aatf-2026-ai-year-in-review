import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'

// The glass in Astra's desk scenes copies the picture, and a graphics card then begins a new pass whose edge
// showed as a line. The call tested here removes the line; on a graphics card, edges in the glass and under it,
// the golden drop and the glint on his nose can round differently by 1 step out of 255.

// A canvas that draws nothing and writes down, in order, what lands on it and whether a clip is on.
function canvas(width,height){
  const drawn=[],kept=[];let clips=0,m=[1,0,0,1,0,0]
  const turn=(a,b,c,d,e,f)=>{const [A,B,C,D,E,F]=m;m=[A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,A*e+C*f+E,B*e+D*f+F]}
  const c={canvas:{width,height},drawn,globalAlpha:1,
    save(){kept.push([clips,m])},restore(){[clips,m]=kept.pop()??[0,m]},clip(){clips++},
    translate(x,y){turn(1,0,0,1,x,y)},scale(x,y){turn(x,0,0,y,0,0)},rotate(a){turn(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0)},transform:turn,
    resetTransform(){m=[1,0,0,1,0,0]},getTransform:()=>({a:m[0],b:m[1],c:m[2],d:m[3],e:m[4],f:m[5]}),
    createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
    beginPath(){},moveTo(){},lineTo(){},rect(){},arc(){},ellipse(){},closePath(){},clearRect(){}}
  for(const how of ['drawImage','fillRect','fill','stroke'])c[how]=(...at)=>{drawn.push({how,at,clips,m,mode:c.globalCompositeOperation,color:c.fillStyle})}
  c.canvas.context=c
  return c
}
globalThis.Path2D=class{constructor(){for(const k of ['moveTo','lineTo','bezierCurveTo','quadraticCurveTo','closePath','ellipse','arc','rect'])this[k]=()=>{}}}
globalThis.document={createElement:()=>{const c=canvas(1,1);return Object.assign(c.canvas,{getContext:()=>c})}}
// The class keeps its paintings by a short form of TypeScript that Node does not take by itself.
const hooks=registerHooks({load:(url,context,next)=>url.endsWith('/src/astra/listen.ts')?{format:'module',source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'}),shortCircuit:true}:next(url,context)})
const {Listening}=await import('../src/astra/listen.ts')
hooks.deregister()

test('Once the glass has read the picture, the next drawing reaches across all of it',()=>{
  const plate={width:1024,height:1024,naturalWidth:1024,naturalHeight:1024},art=new Proxy({},{get:()=>plate})
  for(const [w,h] of [[1920,1080],[886,1920]])for(const t of [2.4,50.65,51.65,52.9,53.4,53.9,54.65]){
    const room=new Listening(art),c=canvas(w,h),seen=[]
    // The copy for the glass goes to a canvas of its own; note how far the picture was by then.
    room.reflected.drawImage=im=>{if(im===c.canvas)seen.push(c.drawn.length)}
    room.draw(c,t,false,canvas(w,h).canvas)
    assert.equal(seen.length,1,`${t} at ${w} by ${h}`)
    const next=c.drawn.slice(seen[0],seen[0]+2)
    assert.deepEqual(next.map(d=>[d.how,...d.at]),[['fillRect',0,0,1,1],['fillRect',w-1,h-1,1,1]],`${t} at ${w} by ${h}`)
    // Under a clip the card would keep to the clip, and the points must add nothing.
    for(const d of next)assert.deepEqual([d.clips,d.m,d.mode,d.color],[0,[1,0,0,1,0,0],'lighter','#00000001'])
  }
})
