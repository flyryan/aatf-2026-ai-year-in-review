import test from 'node:test'
import assert from 'node:assert/strict'

// A canvas that draws nothing and notes what is asked of it, in the binder's own units.
class Path{
  constructor(){this.boxes=[]}
  roundRect(x,y,w,h){this.boxes.push([x,y,w,h])}
}
for(const k of ['moveTo','lineTo','ellipse','rect','closePath','quadraticCurveTo','bezierCurveTo'])Path.prototype[k]=()=>{}
globalThis.Path2D=Path
const none=()=>{},shade={addColorStop:none}
function canvas(){
  let clip=[-1e9,1e9],box=clip,kept=[]
  const seen={strips:[],rings:[],holes:[]}
  let front=false
  const c={canvas:{width:1,height:1},seen,
    save(){kept.push(clip)},restore(){clip=kept.pop()},
    rect(x,y,w){box=[x,x+w]},
    clip(path){if(!path)clip=[Math.max(clip[0],box[0]),Math.min(clip[1],box[1])]},
    createLinearGradient:()=>shade,createRadialGradient:()=>shade,createPattern:()=>shade,measureText:()=>({width:1}),
    drawImage(...a){
      if(a.length===9&&a[7]<8){seen.strips.push([a[5],a[5]+a[7]-.55]);front=true}
    },
    fill(path){
      const b=path?.boxes?.[0]
      if(!b)return
      const [x,,w,h]=b
      // A strip of the turning page: its back, or the shading over its front.
      if(h>=541&&w<8){if(!front)seen.strips.push([x,x+w-1]);front=false}
      // A ring is a bar of 16; the part of it inside the clip is what one sees.
      if(h===16&&b[1]===34){
        const a=Math.max(x,clip[0]),e=Math.min(x+w,clip[1])
        if(e>a)seen.rings.push([a,e])
      }
    }}
  return new Proxy(c,{get:(o,k)=>k in o?o[k]:none,set:(o,k,v)=>(o[k]=v,true)})
}
globalThis.document={createElement:()=>{const c=canvas();return {getContext:()=>c,width:1,height:1}}}
const {papers}=await import('../src/december/ledger.ts')
const {stage}=await import('../src/december/stage.ts')
const a={'drafting-table':{width:1,height:1},hearing:{width:1,height:1}}
const look=(t,w=1920,h=1080)=>{const c=canvas();papers(stage(c,w,h,t,a));return c.seen}
const near=(a,b,e)=>assert.ok(a.length===b.length&&a.flat().every((v,i)=>Math.abs(v-b.flat()[i])<e),JSON.stringify(a)+' ≠ '+JSON.stringify(b))

test('a page of the binder that turns hides the rings under it',()=>{
  for(const [w,h] of [[1920,1080],[1080,1920]])for(const [from,to] of [[2.81,3.83],[7.25,8.57]])for(let t=from;t<to;t+=1/60){
    const {strips,rings}=look(t,w,h)
    assert.equal(strips.length,216)
    // The holes are 13 from the bound edge. All paper beyond them lies over the rings.
    const paper=strips.slice(8).flat(),x0=Math.min(...paper),x1=Math.max(...paper)
    for(const [a,b] of rings){
      const over=Math.min(b,x1)-Math.max(a,x0)
      assert.ok(over<.01,`${w}x${h} at ${t.toFixed(3)}: a ring lies ${over.toFixed(1)} over the page`)
    }
  }
})
test('the rings end in the binder at first, then in the holes of the page on the left',()=>{
  near(look(2.8).rings,[[-35,18]],1e-9)
  for(const t of [3.84,5,7.24,8.58,11])near(look(t).rings,[[-18,18]],1e-9)
  // Nothing jumps where a page starts or comes to rest.
  near(look(2.803).rings,[[-35,18]],.02)
  for(const t of [3.837,7.243,8.577])near(look(t).rings,[[-18,18]],.02)
})
