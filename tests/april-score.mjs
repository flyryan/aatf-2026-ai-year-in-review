import test from 'node:test'
import assert from 'node:assert/strict'

// Notes where the holes and the rings of April's score card land on the picture.
class Path{
  constructor(d){this.d=d}
  ellipse(x,y,rx,ry){this.oval=[x,y,rx,ry]}
}
for(const k of ['rect','moveTo','lineTo','closePath'])Path.prototype[k]=()=>{}
globalThis.Path2D=Path
const none=()=>{},shade={addColorStop:none}
const times=([a,b,c,d,e,f],[A,B,C,D,E,F])=>[a*A+c*B,b*A+d*B,a*C+c*D,b*C+d*D,a*E+c*F+e,b*E+d*F+f]
const from=([a,b,c,d,e,f],[x,y])=>{const n=a*d-b*c;x-=e;y-=f;return [(d*x-c*y)/n,(a*y-b*x)/n]}
function canvas(){
  let m=[1,0,0,1,0,0]
  const kept=[],holes=[],feet=[]
  const c={holes,feet,save(){kept.push(m)},restore(){m=kept.pop()},
    transform(...a){m=times(m,a)},translate(x,y){m=times(m,[1,0,0,1,x,y])},scale(x,y){m=times(m,[x,0,0,y,0,0])},
    rotate(a){m=times(m,[Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0])},
    createLinearGradient:()=>shade,createRadialGradient:()=>shade,measureText:()=>({width:1}),
    fill(p){if(p.oval?.[2]===7&&p.oval[3]===6)holes.push({m,oval:p.oval})},
    // A ring's widest line runs from behind the board to its foot in the hole.
    stroke(p){if(c.lineWidth===9.51)feet.push(times(m,[1,0,0,1,...p.d.match(/-?[\d.]+(?:e-?\d+)?/g).slice(-2).map(Number)]).slice(4))}}
  return new Proxy(c,{get:(o,k)=>k in o?o[k]:none,set:(o,k,v)=>(o[k]=v,true)})
}
const {scorecard}=await import('../src/april/cards.ts')
const look=t=>{const c=canvas();scorecard(c,{},t);return c}

test('the rings of April’s score card stay in the holes of the leaf that comes up',()=>{
  let up=0,over=0
  // The leaf turns from 6.24 to 6.477 s of the scene, 4:25.3 on the scrubber.
  for(let i=-6;i<=36;i++){
    const t=6.24+i/120,{holes,feet}=look(t),leaf=holes.slice(-8)
    assert.equal(feet.length,8)
    // The leaf drawn last is in front until it stands on end. Then the sheet below holds the rings.
    const [a,b,c,d]=leaf[0].m,front=a*d-b*c>0
    if(holes.length>8)front?up++:over++
    for(const [j,{m,oval:[x,y,rx,ry]}] of (front?leaf:holes.slice(0,8)).entries()){
      const [X,Y]=from(m,feet[j]),off=Math.hypot((X-x)/rx,(Y-y)/ry)
      assert.ok(off<1,`at ${t.toFixed(3)} ring ${j+1} ends ${Math.abs(Y-y).toFixed(1)} ${Y>y?'below':'above'} the middle of its hole, whose edge is ${ry} away`)
    }
  }
  assert.ok(up>9&&over>9,`${up} pictures with the leaf in front, ${over} with it going over`)
})
