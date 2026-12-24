import test from 'node:test'
import assert from 'node:assert/strict'

// A context that knows its transform and writes down where each path really lies.
class Path{points=[];moveTo(...v){this.points.push(v)}bezierCurveTo(...v){for(let i=0;i<6;i+=2)this.points.push(v.slice(i,i+2))}closePath(){}}
globalThis.Path2D=Path
const times=(m,n)=>({a:m.a*n.a+m.c*n.b,b:m.b*n.a+m.d*n.b,c:m.a*n.c+m.c*n.d,d:m.b*n.c+m.d*n.d,e:m.a*n.e+m.c*n.f+m.e,f:m.b*n.e+m.d*n.f+m.f})
function context(m){
  const kept=[]
  return {filled:[],save(){kept.push(m)},restore(){m=kept.pop()},getTransform:()=>m,setTransform(a,b,c,d,e,f){m={a,b,c,d,e,f}},
    translate(e,f){m=times(m,{a:1,b:0,c:0,d:1,e,f})},rotate(t){m=times(m,{a:Math.cos(t),b:Math.sin(t),c:-Math.sin(t),d:Math.cos(t),e:0,f:0})},scale(a,d){m=times(m,{a,b:0,c:0,d,e:0,f:0})},
    fill(path){this.filled.push({m,at:path.points.map(([x,y])=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f])})},now:()=>m}
}

test('In Safari the star lies on the same spot, with its corners in the picture’s own pixels',async()=>{
  // paint.ts asks once who draws. light.ts takes the answer of its own copy.
  Object.defineProperty(globalThis,'navigator',{value:{vendor:'Apple Computer, Inc.'},configurable:true})
  const {sparkle}=await import('../src/riemann/light.ts')
  const start={a:1.31,b:.2,c:-.17,d:1.28,e:640,f:380},c=context(start)
  sparkle(c,120,-45,43,.61)
  const [{m,at}]=c.filled
  assert.deepEqual(m,{a:1,b:0,c:0,d:1,e:0,f:0})
  assert.deepEqual(c.now(),start)
  const same=context(start);same.translate(120,-45);same.rotate(.61);same.scale(43,43)
  const n=same.now(),tip=([x,y])=>[n.a*x+n.c*y+n.e,n.b*x+n.d*y+n.f]
  for(const [i,corner] of [[0,[0,-1]],[3,[.82,0]],[6,[0,1]],[9,[-.82,0]]])tip(corner).forEach((v,k)=>assert.ok(Math.abs(v-at[i][k])<1e-9))
  assert.equal(at.length,13)
})
