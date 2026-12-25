import test from 'node:test'
import assert from 'node:assert/strict'
import {chamber,solution} from '../src/september/chamber.ts'
import {count,mote} from '../src/september/particles.ts'
import {lastLight} from '../src/september/paper.ts'
import {agents,station,dispatch,libraryCamera,travel,radius,levels,ceiling} from '../src/september/camera.ts'

test('ten levels hold a thousand distinct lamps each and every depicted signal has a sender',()=>{
  assert.equal(agents,10000)
  const stations=new Map(),occupied=Array(levels).fill(0)
  for(let i=0;i<agents;i++){
    const {x,y,z,level,trigger}=station(i)
    occupied[level]++
    assert.ok(y>0&&y<ceiling)
    assert.ok(Math.abs(Math.hypot(x,z)-(radius-.114))<1e-8)
    stations.set([x,y,z].join(),trigger)
  }
  assert.deepEqual(occupied,Array(10).fill(1000))
  assert.equal(stations.size,10000)
  for(let i=0;i<994;i++){
    const {from,to,start,duration,final}=dispatch(i)
    assert.ok(stations.get(from.join())<start)
    assert.notDeepEqual(from,to)
    if(final){
      assert.ok(start+duration<29.6)
      assert.ok(Math.hypot(to[0],to[2])<2.81&&to[1]<.2)
    }else{
      assert.ok(stations.get(to.join())<start+duration)
    }
  }
})
test('gallery camera stays inside the balconies, faces the water and is independent of frame order',()=>{
  for(const aspect of [.46,.5625,1,1.3,16/9,24/9]){
    for(let i=7*60;i<=30*60;i++){
      const a=libraryCamera(i/60,aspect),[x,y,z]=a.position
      assert.ok(Math.hypot(x,z)<20.9&&y>0&&y<ceiling)
      assert.ok(a.fov>20&&a.fov<130)
      assert.ok(Math.abs(Math.hypot(...a.target.map((v,j)=>v-a.position[j]))-1)<1e-9)
      const b=libraryCamera((i+1)/60,aspect)
      assert.ok(Math.abs(a.roll-b.roll)<.005&&Math.abs(a.pitch-b.pitch)<.025)
    }
    const a=libraryCamera(29.05,aspect)
    assert.ok(Math.abs(a.position[0])+Math.abs(a.position[2])<.000001)
    assert.equal(a.pitch,-Math.PI/2)
    libraryCamera(8,aspect)
    assert.deepEqual(a,libraryCamera(29.05,aspect))
  }
})
test('dolly velocity is continuous on both sides of intermediate keys',()=>{
  const knots=[[2,0],[3,1],[5,6],[7,-2],[9,-3]]
  for(const [time,value] of knots){
    const h=1e-5
    assert.ok(Math.abs((travel(time+h,knots)-2*value+travel(time-h,knots))/h)<.0001)
  }
})

test('the witness stays anchored to the handrail and the full vortex fits both orientations',()=>{
  for(const a of [.4,9/16,1,1.3,16/9,2.35,2.67,3.25]){
    for(let n=32*30;n<46.5*30;n++){
      const q=chamber(a,1,n/30)
      const rail=((q.pawX-q.X)/q.railX)**2+((q.pawY-q.Y+q.railHeight)/q.railY)**2
      assert.ok(Math.abs(rail-1)<1e-8)
      assert.ok(q.pawY+q.k*281<.98)
      assert.ok(q.flowY-q.size*.476>.009)
    }
  }
})

test('the lights accelerate through a shrinking core and stop before the singularity',()=>{
  assert.equal(count,agents)
  for(let i=0;i<count;i++){
    const m=mote(i)
    assert.ok(m.n>=0&&m.n<117&&m.speed>0&&m.start>=0&&m.start<1)
    assert.ok(!m.exposure||m.heat>=.723)
  }
  for(let i=0;i<155;i++){
    const t=41+i/30,a=solution(t),b=solution(t+.01),c=solution(t+.02)
    assert.ok(a.clock<b.clock&&c.clock-b.clock>b.clock-a.clock)
    assert.ok(a.tau>b.tau&&b.tau>0)
  }
  assert.equal(solution(46.5).power,0)
})

test('the 166 pages land in tones too close to flicker',()=>{
  const luminance=hex=>[1,3,5].reduce((sum,i,k)=>{
    const v=parseInt(hex.slice(i,i+2),16)/255
    return sum+[.2126,.7152,.0722][k]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
  },0)
  const before=globalThis.Path2D
  globalThis.Path2D=class{constructor(){return new Proxy({},{get:()=>()=>{}})}}
  try{
    for(const [w,h] of [[1280,720],[720,1280]])for(const t of [53.2,54,54.6]){
      const sheets=new Set(),c=new Proxy({globalAlpha:1},{
        get:(o,k)=>k in o?o[k]:k==='measureText'?()=>({width:1}):k==='bezierCurveTo'?()=>{o.sheet=true}:k==='beginPath'?()=>{o.sheet=false}:
          k==='fill'?()=>{if(o.sheet&&/^#.{6}$/.test(o.fillStyle))sheets.add(o.fillStyle)}:k.startsWith('create')?()=>({addColorStop(){}}):()=>{}})
      lastLight(c,w,h,t)
      const tones=[...sheets].map(luminance)
      assert.equal(tones.length,2)
      // From a tenth on, a change of light counts as a flash.
      assert.ok(Math.abs(tones[0]-tones[1])<.06,tones.join())
    }
  }finally{globalThis.Path2D=before}
})
