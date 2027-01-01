// The Thames at sunset: what stands in the water is mirrored at its own waterline, and touches it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
import {layout,far,meets} from '../src/september/tide.ts'
const {width:W,height:H,top,shore,guard,mirror,rows}=layout
const open=async(name,w,h)=>(await sharp('public/september/'+name+'.webp').resize(w,h).removeAlpha().raw().toBuffer())
const text=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')

test('The mirrored city is a picture of the layout’s size, in both formats',async()=>{
  for(const kind of ['webp','avif']){
    const {width,height}=await sharp('public/september/tide.'+kind).metadata()
    assert.deepEqual([width,height],[W,rows])
  }
  assert.equal(rows,shore+guard+mirror)
})

test('Ship, boats, bridge and quays are mirrored where each meets the water',async()=>{
  const city=await open('river',W,H),tide=await open('tide',W,rows)
  // How far the water below a line is from the painting above it, mirrored there.
  const off=(x0,x1,line,at)=>{
    let sum=0,n=0
    for(let d=3;d<20;d++)for(let x=x0;x<x1;x++)for(let i=0;i<3;i++){
      const y=Math.round(line+d)-top+shore+guard,up=Math.round(2*at-line-d-1)
      sum+=Math.abs(tide[(y*W+x)*3+i]-city[(up*W+x)*3+i]);n++
    }
    return sum/n
  }
  for(const [name,x0,x1,line] of [['ship',1015,1050,783.5],['white boat',1428,1452,784.3],['small boat',1460,1484,780.3],
    ['bridge pier',1153,1164,753.7],['landing stage',1545,1605,831],['left quay',320,460,808.5],['right quay',1700,1760,808]]){
    const own=off(x0,x1,line,line),one=off(x0,x1,line,meets+(line>meets-3?30:0))
    assert.ok(own<22,name+' '+own.toFixed(1))
    assert.ok(own<.75*one,name+' '+own.toFixed(1)+' against '+one.toFixed(1))
  }
})

test('The painting is water up to the hulls and the quays, and not on them',async()=>{
  const tide=await open('tide',W,rows),wet=(x,y)=>tide[((Math.round(y)-top)*W+x)*3]
  for(const [x,y] of [[1200,770],[960,790],[1300,800],[1030,790],[1440,792],[700,812]])assert.ok(wet(x,y)>235,'water '+x+','+y+' '+wet(x,y))
  for(const [x,y] of [[1030,770],[1440,770],[1470,770],[1200,738],[1158,748],[500,780],[1800,790]])assert.ok(wet(x,y)<20,'dry '+x+','+y+' '+wet(x,y))
})

test('Close to us there is one surface, with one line',()=>{
  assert.equal(far(753.7,780),753.7)
  assert.equal(far(753.7,1150),meets)
})

test('Both rivers draw from it, and it is fetched with the painting',()=>{
  const shader=text('src/september/riverside.ts'),canvas=text('src/september/canvas-river.ts')
  assert.match(shader,/texture2D\(tide,/)
  assert.match(shader,/mirrored\(/)
  assert.match(canvas,/skyline\(art\.river,art\.tide\)/)
  assert.match(text('src/september/reel.ts'),/a\.river,a\.tide/)
  assert.ok(JSON.stringify(JSON.parse(text('art/september/layers.json'))).includes('"river","tide"'))
})

test('The far water is read at every dot, so no line lies over it',()=>{
  // A picture read in only some dots of a block of four comes out too fine or too coarse along the edge.
  const main=text('src/september/riverside.ts').split('void main(){').find(s=>s.includes('float wet=1.'))
  const before=main.slice(0,main.indexOf('if(d.z>='))
  assert.match(before,/known=texture2D\(tide,place\)/)
  assert.match(before,/vec3 town=city\(at,0\.\);/)
  const branches=main.slice(main.indexOf('if(d.z>='),main.indexOf('float depth='))
  assert.doesNotMatch(branches,/texture2D\(|city\(/)
})

test("The bridge's shadow ends at the banks",()=>{
  // Past the quay it drew a thin dark line over the far water beside the warehouses.
  const line=text('src/september/riverside.ts').match(/float shade=(.*);/)[1]
  const smoothstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
  const shade=(x,z)=>Function('p','smoothstep','abs','return '+line)({x,z},smoothstep,Math.abs)
  assert.equal(shade(0,0),1)
  assert.equal(shade(-160,5),1)
  assert.equal(shade(-185,0),0)
  assert.equal(shade(185,0),0)
  assert.equal(shade(0,40),0)
  assert.equal(shade(-400,40),0)
})
