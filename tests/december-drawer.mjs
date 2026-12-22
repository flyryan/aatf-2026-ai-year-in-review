import test from 'node:test'
import assert from 'node:assert/strict'
import {pose,rest,reach,deep,mouth,outline,drawer} from '../src/december/robot.ts'
import {lens,transform,plane} from '../src/december/space.ts'
import {smooth as ease,mix} from '../src/stage/math.ts'

const frames=Array.from({length:397},(_,i)=>i/60)
test('the back of the drawer never leaves the cabinet, and never comes out of its back wall',()=>{
  for(const t of frames){
    const {out}=pose(t),back=out+10-deep
    assert.ok(back+14<mouth,'the inner back is in front of the opening at '+t)
    assert.ok(back>-218,'the drawer is longer than the cabinet at '+t)
    assert.ok(out>=0&&out<=reach)
  }
})
test('the whole block is over the drawer floor before it shuts and after it opens',()=>{
  for(const t of [1.1,1.5,4.7,6.3]){
    const {out}=pose(t),front=out-43
    // Between the back board and the inside of the front, on the boards.
    assert.ok(front-86>out+10-deep+14&&front<out-1)
    assert.equal(rest+43,179)
  }
  assert.ok(reach-43-86>mouth,'an open drawer shows all of the block')
})
test('every board is painted at every distance, so none can switch on part way out',()=>{
  class Path{path=[];moveTo(...p){this.path.push(p)}lineTo(...p){this.path.push(p)}closePath(){}}
  const before=globalThis.Path2D
  globalThis.Path2D=Path
  try{
    const boards=out=>{
      const fills=[],gradient={addColorStop(){}}
      const c=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:k==='fill'?q=>fills.push(q.path.length):()=>gradient,set:()=>true})
      drawer(c,lens(transform(.05,-.47)),0,out)
      return fills.join()
    }
    for(let out=0;out<=reach;out+=.5)assert.equal(boards(out),boards(reach),'at '+out)
  }finally{globalThis.Path2D=before}
})
test('no face of the drawer appears or vanishes between neighbouring frames',()=>{
  const area=q=>Math.abs(q.reduce((n,[x,y],i)=>{const [u,v]=q[(i+1)%q.length];return n+x*v-u*y},0))/2
  const clip=(q,[a,b])=>q.flatMap((p,i)=>{
    const r=q[(i+1)%q.length],side=([x,y])=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0])
    const s=side(p),e=side(r),m=s/(s-e)
    const cut=[p[0]+(r[0]-p[0])*m,p[1]+(r[1]-p[1])*m]
    return s>=0?(e>=0?[r]:[cut]):(e>=0?[cut,r]:[])
  })
  const past=(q,shape)=>shape.reduce((q,p,i)=>q.length?clip(q,[p,shape[(i+1)%shape.length]]):q,q)
  let prior
  for(let i=0;i<=6.4*240;i++){
    const t=i/240,{out,fly}=pose(t),z=out+10,back=z-deep+14
    const p=lens(transform((.12-.2*ease(.1,5.3,t))*(1-fly),mix(-.47,-1.5,fly)))
    const mouthShape=outline(plane(p,-112,93,mouth,224,117))
    const faces={
      back:past(outline(plane(p,-100,102,back,200,99)),mouthShape),
      floor:outline([p(-100,179,Math.max(mouth,z)),p(100,179,Math.max(mouth,z)),p(100,179,mouth),p(-100,179,mouth)])
    }
    const now=Object.fromEntries(Object.entries(faces).map(([k,q])=>[k,q.length>2?area(q):0]))
    if(prior)for(const k in now)assert.ok(Math.abs(now[k]-prior[k])<520,k+' jumps by '+Math.abs(now[k]-prior[k]).toFixed(0)+' at '+t)
    prior=now
  }
})
