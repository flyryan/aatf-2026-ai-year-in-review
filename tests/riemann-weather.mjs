import test from 'node:test'
import assert from 'node:assert/strict'
import {view} from '../src/riemann/light.ts'
import sharp from 'sharp'
import {lunarHaze,moon} from '../src/riemann/highair.ts'
import {aisle,Lights,restraint} from '../src/riemann/lightfield.ts'
import {clipped} from '../src/riemann/flight.ts'
import {banks,bodies,relief,veil,solid,misty,swelling,grown,beside,handover,ahead} from '../src/riemann/mist.ts'

const formats=[[1920,1080],[1440,1080],[1080,1920],[2340,1080]]

test('A bank of cloud is solid inside and ends in billows, never along a straight side',()=>{
  const {w,h,most}=relief,all=bodies()
  for(const id of [0,1]){
    const thick=(x,y)=>all[4*(y*w+x)+id]/255*most
    for(let x=0;x<w;x++)for(const y of [0,h-1])assert.ok(thick(x,y)<veil,'cut off above or below')
    for(let y=0;y<h;y++)for(const x of [0,w-1])assert.ok(thick(x,y)<veil,'cut off at a side')
    for(let y=h*.3|0;y<h*.6;y++)for(let x=w*.3|0;x<w*.7;x++)assert.ok(thick(x,y)>solid,'see-through in the middle')
    // Between its first and last solid point a side moves in and out.
    for(const step of [1,-1]){
      const edge=[]
      for(let y=h*.25|0;y<h*.7;y++){
        let x=step>0?0:w-1
        while(thick(x,y)<(veil+solid)/2)x+=step
        edge.push(x/w)
      }
      assert.ok(Math.max(...edge)-Math.min(...edge)>.05)
    }
  }
})

test('Every bank has formed before the camera can reach it, and passes from one picture to the other without a gap',()=>{
  for(const p of banks){
    assert.equal(grown(p,misty),0)
    assert.equal(grown(p,misty+p.late+swelling),1)
    assert.ok(p.late+swelling<1.52)
  }
  assert.ok(beside<handover&&handover<ahead)
})

test('The moon is solid from the start and comes in over the lower edge',()=>{
  for(const [w,h] of formats){
    const v=view(w,h)
    let last,first
    for(let t=50.6;t<54;t+=1/60){
      const {at:[x,y],r}=moon(v,t)
      if(y-r<v.h&&!first){first=t;assert.ok(y-r>v.h*.97,'it appears in the middle of the picture')}
      if(last)assert.ok(Math.hypot(x-last[0],y-last[1])<v.h*.013,'it jumps')
      last=[x,y]
    }
    assert.ok(first>51.4&&first<52.1)
  }
})

test('A crane shadow on the road is cut in front of the camera, never thrown into the sky',()=>{
  const ahead=[[0,1,4],[1,1,5],[1,2,6]]
  assert.deepEqual(clipped(ahead),ahead)
  assert.deepEqual(clipped(ahead.map(([x,y])=>[x,y,-2])),[])
  // One corner behind the camera leaves four corners, two leave a triangle.
  for(const [behind,left] of [[1,4],[2,3]]){
    const cut=clipped(ahead.map((p,i)=>i<behind?[p[0],p[1],-.4]:p))
    assert.equal(cut.length,left)
    assert.ok(cut.every(p=>p[2]>1&&p[1]>=1&&p[1]<=2))
  }
})

test('Light that piles up in one line of sight is held back, and the two sides of the window look alike',()=>{
  let before=0
  for(let light=0;light<900;light+=.5){
    const now=light*restraint(light)
    assert.ok(now>before-1e-9&&now<37.001)
    before=now
  }
  assert.equal(restraint(20),1)
  const images=[]
  const surface=()=>{
    const canvas={width:0,height:0}
    return new Proxy({},{get:(o,k)=>k==='canvas'?canvas:k in o?o[k]:k==='createImageData'?(w,h)=>{
      const im={width:w,height:h,data:new Uint8ClampedArray(w*h*4)};images.push(im);return im
    }:k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{o[k]=v;return true}})
  }
  const had=globalThis.document,path=globalThis.Path2D
  globalThis.Path2D=class{}
  globalThis.document={createElement:()=>{const c=surface();return Object.assign(c.canvas,{getContext:()=>c,addEventListener(){}})}}
  for(const [w,h] of [[1600,900],[900,1600]]){
    const v=view(w,h),lights=new Lights
    lights.trace();lights.imprint={}
    for(const t of [76.4,77.4,78.4]){
      const cam=aisle(v,t)
      lights.draw(surface(),v,t,cam)
      const im=images.at(-1),q=im.width/v.w,middle=cam.x*q,wide=16
      const columns=new Float64Array(Math.ceil(im.width/wide))
      for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++){
        const n=4*(y*im.width+x)
        columns[x/wide|0]+=im.data[n]+im.data[n+1]+im.data[n+2]
      }
      const most=(from,to)=>Math.max(...columns.slice(Math.max(0,from),to))
      const left=most(0,middle/wide-2|0),right=most(middle/wide+3|0,columns.length)
      assert.ok(left<right*2&&right<left*2,'at '+t+' one side is '+(left/right).toFixed(2)+' times as bright')
    }
  }
  globalThis.document=had;globalThis.Path2D=path
})

test('The haze in front of the moon ends at its painted edge',async()=>{
  const {data,info:{width:w,height:h}}=await sharp('public/riemann/luna.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const c=(w-1)/2,reach=turn=>{
    let r=w/2
    while(r>0&&!(data[4*(Math.round(c+r*Math.sin(turn))*w+Math.round(c+r*Math.cos(turn)))+3]>127))r-=.5
    return r/(w/2)
  }
  assert.equal(w,h)
  let arc
  lunarHaze({beginPath(){},fill(){},arc(...a){arc=a},createLinearGradient:()=>({addColorStop(){}})},300,200,100,150,260)
  assert.deepEqual(arc.slice(0,2),[300,200])
  for(let turn=0;turn<6.28;turn+=.05){
    const past=arc[2]/100-reach(turn)
    assert.ok(Math.abs(past)<.006,'the haze ends '+(past*100).toFixed(1)+' % of the radius away from the moon at '+turn.toFixed(2))
  }
})
test('A light flickers in the time of its own phase',()=>{
  const lights=new Lights,{seed,order}=lights.trace(),swing=lights.flicker()
  assert.equal(swing.length,2*seed.length)
  for(const t of [73,84.21,97.9])for(let i=0;i<seed.length;i+=1009){
    const now=Math.cos(t*4.32)*swing[2*i]-Math.sin(t*4.32)*swing[2*i+1]
    assert.ok(Math.abs(now-Math.cos(seed[i]*1382+t*4.32+order[i]*.14))<1e-9)
  }
})
