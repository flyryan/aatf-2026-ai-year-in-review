import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {view} from '../src/riemann/light.ts'
import {aisle} from '../src/riemann/lightfield.ts'
import {capitals,eye,span,flyThrough,impression} from '../src/riemann/inscription.ts'
import {lattice} from '../src/riemann/tracery.ts'
import {clearTitle,verdict} from '../src/riemann/verdict.ts'

test('the camera follows the O into the same glass on every screen',()=>{
  for(const [w,h] of [[2560,1080],[1920,1080],[844,390],[1160,1000],[1159,1000],[393,852],[1080,1920]]){
    const v=view(w,h)
    let last=0
    for(let t=99.27;t<clearTitle;t+=1/60){
      const cam=aisle(v,t),{x,y,k,r}=flyThrough(v,t,cam.r)
      assert.ok(Math.hypot(x-cam.x,y-cam.y)<1e-6)
      assert.ok(r>last&&r<=cam.r+1e-6)
      last=r
      if(t<=103.14){
        assert.ok(x-eye*k>.03*v.w&&x+(span-eye)*k<.97*v.w)
        assert.ok(y-52*k>.25*v.h&&y+52*k<.75*v.h)
      }
      if(t>=104.18)assert.ok(Math.abs(r-cam.r)<1e-6)
    }
  }
})

// Rasterise the hand-drawn stencil in Node. Record only what is sent
// to the final canvas, including the tips of any diffraction spikes.
async function lettering(){
  const paths=capitals.map(g=>`<path transform="translate(${g.x} 0)" d="${g.d}"/>`).join('')
  const svg=`<svg width="${span*4}" height="424" viewBox="0 -3 ${span} 106" fill-rule="evenodd">${paths}</svg>`
  const {data,info}=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  return impression(lattice(),{data,width:info.width,height:info.height})
}

function record(v,t,m){
  const dots=[],tips=new Map()
  let at
  const c={
    save(){},restore(){},rotate(){},
    translate(x,y){at=x+','+y},
    scale(r){tips.set(at,r)},
    fill(path){for(const p of path.points){
      p.r=Math.max(p.r,tips.get(p.x+','+p.y)??0)
      p.color=this.fillStyle
      dots.push(p)
    }}
  }
  verdict(c,v,t,m)
  return dots.sort((a,b)=>a.x-b.x)
}

test('PROVED holds as separate, moving points even under the bright travelling wave',async t=>{
  const m=await lettering()
  const previous=globalThis.Path2D
  globalThis.Path2D=class {
    points=[]
    moveTo(){} lineTo(){}
    arc(x,y,r){this.points.push({x,y,r})}
  }
  t.after(()=>{if(previous)globalThis.Path2D=previous;else delete globalThis.Path2D})
  for(const v of [view(1280,720),view(393,852)]){
    let first
    for(let time=99.75;time<=103.14;time+=.125){
      const dots=record(v,time,m)
      assert.ok(dots.length>700)
      assert.ok(new Set(dots.map(p=>p.color)).size>5)
      const radii=dots.map(p=>p.r),outer=Math.max(...radii)
      assert.ok(outer>1.7*Math.min(...radii))
      for(const [i,p] of dots.entries()){
        for(let j=i+1;j<dots.length&&dots[j].x-p.x<p.r+outer;j++){
          const q=dots[j]
          if(Math.abs(p.y-q.y)>=p.r+q.r)continue
          assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>p.r+q.r,'lights merged at '+time)
        }
      }
      if(first){
        assert.equal(dots.length,first.length)
        assert.notEqual(dots[0].x,first[0].x)
      }else first=dots
    }
  }
})
