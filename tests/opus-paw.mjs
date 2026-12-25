import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {cels} from '../src/opus/room.ts'
import {view} from '../src/opus/shots.ts'

const {data,info:{width:w,height:h}}=await sharp('public/opus/offer.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true})
// Every place below his chin that is painted in one kind of color.
const where=is=>{
  const found=[]
  for(let y=Math.round(h*.5);y<h;y++)for(let x=0;x<w;x++){
    const [r,g,b,a]=data.subarray((y*w+x)*4,(y*w+x)*4+4)
    if(a>250&&is(r,g,b))found.push([x/w,y/h])
  }
  return found
}
const middle=p=>[0,1].map(i=>p.reduce((s,q)=>s+q[i],0)/p.length)
const pencil=where((r,g,b)=>r>200&&g>120&&g<200&&b<90),scarf=where((r,g,b)=>r>180&&g<70&&b<60)

test('he holds the pencil out in his left paw, the one he writes with',()=>{
  assert.ok(pencil.length>2000&&scarf.length>2000)
  // He faces us, so his left is on our right.
  assert.ok(middle(pencil)[0]>middle(scarf)[0]+.1)
  assert.ok(pencil.filter(([x])=>x<.33).length<20,'nothing yellow on the other side')
})

test('the town leaves the pencil in sight while he offers it, upright too',()=>{
  const {x,y,size}=cels.offer,[u,v]=middle(pencil)
  for(const [W,H] of [[1920,1080],[1440,1080],[2160,1000],[1080,1920],[550,950],[390,844],[360,800]])for(let b=126;b<=131;b+=.5){
    const {frame:f}=view(b,W/H),tall=W<H
    // As studio() in film.ts seats him at the wider desk.
    const X=(x+u*size+70-f.x)/f.width+.5,Y=(y+v*size+(f.duck??0)-11-f.y)/(f.width*H/W)+.5
    // Upright, the tall fir and the hill begin at the right of this.
    assert.ok(X>.1&&X<(tall?.72:.95)&&Y>.1&&Y<(tall?.71:.8),W+'x'+H+' at beat '+b+': '+X.toFixed(2)+', '+Y.toFixed(2))
  }
})
