import assert from 'node:assert/strict'
import test from 'node:test'

// The brass rings in Riemann's observatory carry small lamps. What a graphics card paints up to the first glow is
// one pass, as large as the ring, and its edge showed as a thin upright line at 22:54. The star on the lamp ends that
// pass, so the two empty points that make it cover the picture have to come right behind the glow.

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
const {armillary}=await import('../src/riemann/brass.ts')

test('Behind the first glow on a brass ring, the next drawing reaches across the picture',()=>{
  for(const [w,h] of [[1920,1080],[886,1920]])for(const front of [false,true]){
    const c=canvas(w,h)
    c.translate(w/2,h/2)
    armillary(c,480,.6,.8,front,6.6,2,1)
    const first=c.drawn.findIndex(d=>d.how==='drawImage'),next=c.drawn.slice(first+1,first+3)
    assert.ok(first>0,'a lamp is lit')
    assert.deepEqual(next.map(d=>[d.how,...d.at]),[['fillRect',0,0,1,1],['fillRect',w-1,h-1,1,1]])
    // Under a clip the card would keep to the clip, and the points must add nothing.
    for(const d of next)assert.deepEqual([d.clips,d.m,d.mode,d.color],[0,[1,0,0,1,0,0],'lighter','#00000001'])
    // Once is enough for a ring, and lamps that are out need none.
    assert.equal(c.drawn.filter(d=>d.how==='fillRect').length,2)
    const dark=canvas(w,h)
    armillary(dark,480,.6,.8,front,6.6,2,0)
    assert.ok(!dark.drawn.some(d=>d.how==='fillRect'))
  }
})
