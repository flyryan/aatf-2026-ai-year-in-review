import test from 'node:test'
import assert from 'node:assert/strict'
import {arcade,closeCamera,swing} from '../src/riemann/closeup.ts'
import {rush,spread,clearSmear} from '../src/riemann/smear.ts'
import {leaveCity,liftoff,streak} from '../src/november/finale/index.ts'
import {flight} from '../src/november/finale/whirl.ts'
import {view} from '../src/riemann/light.ts'

const shapes=[[1920,1080],[1440,1080],[1080,1920],[2340,1080]].map(s=>view(...s))
const over=(a,b,step=1/60)=>Array.from({length:Math.round((b-a)/step)},(_,i)=>a+i*step)

test('The copies of the arcade lie evenly along its way and centred on its place',()=>{
  for(const length of [1,9,24]){
    let all=[0]
    for(const taps of spread(length))all=all.flatMap(x=>taps.map(y=>x+y))
    all.sort((a,b)=>a-b)
    const step=length/all.length
    all.forEach((x,i)=>assert.ok(Math.abs(x-(i+.5-all.length/2)*step)<1e-9))
  }
})

test('While the arcade is fast the bars of its railing run into one another, and at rest it is sharp',()=>{
  for(const v of shapes){
    // One bar every 83, its own width included.
    for(const t of over(60.1,61.3))assert.ok(swing(v,t)>83-8,`${v.w} ${t}`)
    for(const t of over(63,69))assert.equal(swing(v,t),0)
    // From full speed to rest without a jump.
    for(const t of over(61.2,69))assert.ok(Math.abs(swing(v,t)-swing(v,t+1/60))<5,`${v.w} ${t}`)
  }
})

test('The arcade stands where the camera of the close-up puts it',()=>{
  for(const v of shapes)for(const t of over(60,69,.25)){
    const {drift}=closeCamera(v,t)
    assert.ok(Math.abs(arcade(v,t).x-v.w*(v.portrait?.56:.71)-.81*v.h*drift)<1e-9)
  }
})

// Each canvas keeps the copies that are in it as [scale, x, y, weight].
const canvas=(width,height)=>{
  const el={width,height,copies:[[1,0,0,1]]}
  let m=[1,0,0]
  const c={canvas:el,globalAlpha:1,setTransform(a,b,d,e,x,y){m=[a,x,y]},save(){},restore(){},fillRect(){},createRadialGradient:()=>({addColorStop(){}}),
    drawImage(from,x,y,w=from.width){
      const k=w/from.width,[s,X,Y]=m,add=from.copies.map(([a,u,v,n])=>[s*k*a,s*k*u+X,s*k*v+Y,n*c.globalAlpha])
      el.copies=c.globalCompositeOperation==='copy'?add:[...el.copies.map(([a,u,v,n])=>[a,u,v,n*(1-c.globalAlpha)]),...add]
    }}
  el.getContext=()=>c
  return el
}
// Run with canvases that exist only as such lists.
const drawn=run=>{
  const before=globalThis.document
  globalThis.document={createElement:()=>canvas(1,1)}
  clearSmear()
  try{run()}finally{globalThis.document=before;clearSmear()}
}

test('In a dive every copy grows out of the point the camera heads for, evenly and without an edge',()=>drawn(()=>{
  const c=canvas(1000,600).getContext(),length=.12
  rush(c,700,200,length)
  const copies=c.canvas.copies.slice(1).sort((a,b)=>a[0]-b[0])
  assert.equal(copies.length,32)
  copies.forEach(([k,x,y,n],i)=>{
    assert.ok(Math.abs(Math.log(k)-i*length/32)<1e-9)
    assert.ok(Math.abs(700*k+x-700)<1e-9&&Math.abs(200*k+y-200)<1e-9)
    assert.ok(x<=1e-9&&y<=1e-9&&1000*k+x>=1000-1e-9&&600*k+y>=600-1e-9)
    assert.ok(Math.abs(n-1/32)<1e-9)
  })
}))

test('The dive at the beacon begins and ends sharp',()=>{
  for(const [w,h] of [[1920,1080],[1440,1080],[1080,1920],[2340,1080]]){
    const all=over(271,273.7).map(t=>[flight(w,h,t).zoom,streak(w,h,t)])
    assert.ok(all[0][1]<.002&&all.at(-1)[1]<.002)
    const most=Math.max(...all.map(a=>a[1]))
    assert.ok(most>.08&&most<.16)
    all.slice(1).forEach(([,length],i)=>assert.ok(length>=0&&Math.abs(length-all[i][1])<.012))
  }
})

test('Skunky is no part of the dive: the city is spread before he is drawn, and he is gone before the night comes',()=>drawn(()=>{
  let most=0
  for(const t of over(270.9,272.4)){
    const c=canvas(1920,1080).getContext()
    c.translate=c.scale=()=>{}
    let gone,spreads
    leaveCity(c,1920,1080,t,part=>{gone=part();spreads=c.canvas.copies.length})
    assert.equal(gone,liftoff(t))
    // Nothing is spread any more once he has been drawn.
    assert.equal(c.canvas.copies.length,spreads)
    most=Math.max(most,spreads)
  }
  assert.equal(most,33)
  // From rest, without a jump, and never back.
  assert.equal(liftoff(271.06),0)
  assert.ok(liftoff(271.06+1/60)<.001)
  for(const t of over(271,272.6)){
    const step=liftoff(t+1/60)-liftoff(t)
    assert.ok(step>=0&&step<.04)
  }
  assert.equal(liftoff(272.23),1)
}))
