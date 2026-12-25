import test from 'node:test'
import assert from 'node:assert/strict'
import {arcade,closeCamera,swing} from '../src/riemann/closeup.ts'
import {rush,spread,clearSmear} from '../src/riemann/smear.ts'
import {leaveCity,liftoff,streak} from '../src/november/finale/index.ts'
import {flight} from '../src/november/finale/whirl.ts'
import {view} from '../src/riemann/light.ts'
import {Matrix4,PerspectiveCamera,Vector4} from 'three'
import {align} from '../src/riemann/city.ts'
import {flyby,road} from '../src/riemann/causeway.ts'
import {Shutter,exposure,low} from '../src/riemann/shutter.ts'
import {Crossing} from '../src/riemann/city.ts'
import {focus,onrush} from '../src/riemann/observatory.ts'
import {stillTime} from '../src/riemann/story.ts'
import {stageTime} from '../src/riemann/interview.ts'
import {bridgeGeometry,silhouette} from '../src/riemann/viaduct.ts'
import {landscape} from '../src/riemann/dawnlight.ts'
import {lightsAt} from '../src/riemann/causeway.ts'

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

test('Low above the road the lens opens and closes without a jump, and is shut before and after',()=>{
  for(const t of [100,low[0],low[1],140])assert.equal(exposure(t),0)
  for(const t of over(...low)){
    assert.ok(exposure(t)>=0&&exposure(t)<=.066)
    assert.ok(Math.abs(exposure(t+1/60)-exposure(t))<.0015)
  }
})

test('Every point is spread along its own way while the lens is open: the road far, the city on the horizon not at all',()=>{
  const shutter=new Shutter(null),{before,after,lens,water}=Object.fromEntries(Object.entries(shutter.scene.children[0].material.uniforms).map(([k,u])=>[k,u.value]))
  let copies=0
  const renderer={autoClear:true,copyFramebufferToTexture(){copies++},render(){assert.equal(this.autoClear,false)}}
  for(const v of shapes)for(const t of [127,128,129.6,131,134]){
    const camera=new PerspectiveCamera(63,1.77,.2,3400),g=flyby(t,v)
    align(camera,v,g)
    shutter.draw(renderer,camera,v,t,align)
    const seen=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const at=(m,p)=>{const q=new Vector4(...p,1).applyMatrix4(m);return [(q.x/q.w+1)/2*v.w,(1-q.y/q.w)/2*v.h,q.z/q.w]}
    const way=point=>{
      const [x,y,z]=at(seen,point),p=[2*x/v.w-1,1-2*y/v.h,z]
      const [from,to]=[before,after].map(m=>at(m,p))
      // Both ends lie where the flight itself sees the point at that moment.
      for(const [end,s] of [[from,-1],[to,1]]){
        const [X,Y]=flyby(t+s*exposure(t)/2,v).pixel(point)
        assert.ok(Math.hypot(end[0]-X,end[1]-Y)<.05,`${v.w} ${t}`)
      }
      const away=1/(lens.x-lens.y*z),real=g.world(point).z
      assert.ok(Math.abs(away/real-1)<1e-3)
      return [to[0]-from[0],to[1]-from[1]]
    }
    const stone=way(road(g.center+14)),spire=way([0,300,-1740])
    // What the turning camera does to the horizon is taken away again.
    const p=at(seen,[0,300,-1740]),q=[2*p[0]/v.w-1,1-2*p[1]/v.h,1]
    const [a,b]=[before,after].map(m=>at(m,q))
    assert.ok(Math.hypot(spire[0]-(b[0]-a[0]),spire[1]-(b[1]-a[1]))*v.q<2,`${v.w} ${t}`)
    assert.ok(Math.hypot(...stone)>.02*v.h,`${v.w} ${t}`)
    // The water is where the height above it is nothing.
    const [x,y,z]=at(seen,[30,0,-g.center-200])
    assert.ok(Math.abs(-(water.x*(2*x/v.w-1)+water.y*(1-2*y/v.h)+water.w)/water.z-z)<1e-9)
  }
  assert.equal(copies,20)
  assert.equal(renderer.autoClear,true)
})

test('The brass of the great glass streaks only while the camera dives into it',()=>{
  for(const v of shapes){
    // From 34.52 on the light covers the whole glass.
    const all=over(32,34.52).map(t=>onrush(v,t))
    for(const t of over(32,33.75))assert.equal(onrush(v,t),0)
    all.slice(1).forEach((length,i)=>assert.ok(length>=0&&Math.abs(length-all[i])<.02))
    assert.ok(Math.max(...all)>.08&&Math.max(...all)<.16)
    // A twenty-fifth of a second of its own way, less what the eye follows anyway.
    for(const t of over(34,34.7,.1)){
      const way=Math.log(focus(v,t+.02).r/focus(v,t-.02).r)
      assert.ok(onrush(v,t)<way&&onrush(v,t)>way-.03,`${t} ${way} ${onrush(v,t)}`)
    }
  }
})

test('Only what flies with the glass is spread, the hall behind it is left alone',()=>drawn(()=>{
  const run=reach=>{
    const made=[],sheets=globalThis.document.createElement
    globalThis.document.createElement=()=>{
      const el=sheets(),c=el.getContext()
      c.createRadialGradient=(...at)=>{const g={at,stops:[],addColorStop(k,colour){g.stops.push([k,colour])}};made.push(g);return g}
      return el
    }
    clearSmear()
    rush(canvas(1000,600).getContext(),500,300,.1,reach)
    globalThis.document.createElement=sheets
    return made
  }
  assert.equal(run().length,1)
  const [,rim]=run(300)
  // The copies are half as large as the picture.
  assert.deepEqual(rim.at,[250,150,150,250,150,195])
  assert.deepEqual(rim.stops,[[0,'#000'],[1,'#0000']])
}))

test('With reduced motion no still picture is spread',()=>{
  const stills=new Set(over(0,200,.05).map(stillTime))
  assert.ok(stills.size>30)
  for(const still of stills){
    const t=stageTime(still)
    for(const v of shapes){
      if(t<34.84)assert.equal(onrush(v,t),0)
      if(t>59&&t<69)assert.ok(swing(v,t)<1)
    }
  }
  // One of them is taken in the middle of the low flight over the road.
  assert.ok([...stills].some(still=>exposure(stageTime(still))>.03))
  const asked=[],city={init(){},city:{render:(...all)=>asked.push(all.at(-1))}}
  Crossing.prototype.draw.call(city,0,0,130.66,0,true)
  Crossing.prototype.draw.call(city,0,0,130.66,0)
  assert.deepEqual(asked,[true,false])
})

test('The numbered plates go by too softly to flicker, and every number can be read',()=>{
  // More than three a second, so the swing from plate to gap has to stay small.
  assert.ok(1/(lightsAt(3)-lightsAt(2))>3)
  const numbers=(code,pattern)=>code.match(pattern).slice(1).map(Number)
  const tone=numbers(landscape,/paint=engraving\*vec3\(([\d.]+),([\d.]+),([\d.]+)\)/)
  const [less,from,to]=numbers(landscape,/lit\*\(1\.-([\d.]+)\*smoothstep\(([\d.]+),([\d.]+),lag\)\)/)
  const light=rgb=>rgb.map(c=>Math.min(1,c)).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0)
  // The enamel and the ink that numerals() paints, #cb9d62 on average and #191521.
  const enamel=[.796,.616,.384],ink=[.098,.082,.129],other=c=>light(c.map((x,i)=>x*tone[i]))
  const contrast=(a,b)=>(a+.05)/(b+.05)
  assert.ok(other(enamel)<.15,`${other(enamel)}`)
  assert.ok(contrast(other(enamel),other(ink))>3,`${contrast(other(enamel),other(ink))}`)
  // The gold strikes at full light and then settles, still far above the others.
  const gold=[1,.632,.171].map((c,i)=>c+[.04,.31,.53][i]*enamel[1])
  assert.ok(from>.1&&to<1)
  assert.ok(light(gold.map(c=>c*(1-less)))>3.5*other(enamel))
})

test('From every side the struts of a tower have a thickness',()=>{
  const p=bridgeGeometry().getAttribute('position').array
  for(const [x,z,h,r] of [[-81,-494,43,19],[-88,-722,31,18],[98,-526,29,12],[125,-224,18,12]]){
    const {head,lift,spire}=silhouette(x,z,h,r)
    if(!spire)continue
    const ends=Array.from({length:6},()=>[])
    for(let i=0;i<p.length;i+=3){
      const dx=p[i]-x,dz=p[i+2]-z,far=Math.hypot(dx,dz)/r
      if(Math.abs(p[i+1]-head-1.22*lift)<.001&&far>.12&&far<.2)ends[Math.round(Math.atan2(dx,dz)/Math.PI*3+6)%6].push([dx/r,dz/r])
    }
    for(const end of ends){
      assert.ok(end.length>=4)
      for(let a=0;a<Math.PI;a+=.1){
        const at=end.map(([u,v])=>u*Math.cos(a)+v*Math.sin(a))
        assert.ok(Math.max(...at)-Math.min(...at)>.02,`${x} ${a}`)
      }
    }
  }
})
