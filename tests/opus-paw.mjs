import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {cels} from '../src/opus/room.ts'
import {view} from '../src/opus/shots.ts'
import {onto,out} from '../src/opus/reach.ts'

// Every place on a picture that is painted in one kind of color, in fractions
// of the drawing. The arm has a sheet of its own, with two pieces on it.
async function where(file,is,place=(u,v)=>[u,v]){
  const {data,info:{width:w,height:h}}=await sharp('public/opus/'+file).ensureAlpha().raw().toBuffer({resolveWithObject:true}),found=[]
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const [r,g,b,a]=data.subarray((y*w+x)*4,(y*w+x)*4+4),p=a>250&&is(r,g,b)&&place(x/w,y/h)
    if(p&&p[1]>.5)found.push(p)
  }
  return found
}
const middle=p=>[0,1].map(i=>p.reduce((s,q)=>s+q[i],0)/p.length)
const yellow=(r,g,b)=>r>200&&g>120&&g<200&&b<90
const pencil=b=>where('offer-arm.webp',yellow,(u,v)=>onto(u,v,b)),scarf=await where('offer.webp',(r,g,b)=>r>180&&g<70&&b<60)

test('he holds the pencil out in his left paw, the one he writes with',async()=>{
  const held=await pencil(130.5)
  assert.ok(held.length>2000&&scarf.length>2000)
  // He faces us, so his left is on our right.
  for(const b of [125,130.5])assert.ok(middle(await pencil(b))[0]>middle(scarf)[0]+.02,'at beat '+b)
  assert.ok(held.filter(([x])=>x<.33).length<20,'nothing yellow on the other side')
  assert.equal((await where('offer.webp',yellow)).filter(([,y])=>y>.6).length,0,'no second pencil on him')
})

test('the pencil lies level all the way, its point towards the page',async()=>{
  // The wood at one end, the eraser at the other. The paw hides parts of the yellow.
  const wood=(r,g,b)=>r>215&&g>165&&g<225&&b>125&&b<195,pink=(r,g,b)=>r>215&&g>105&&g<165&&b>105&&b<170
  const end=(is,b)=>where('offer-arm.webp',is,(u,v)=>onto(u,v,b))
  for(let b=124;b<=132.5;b+=.25){
    const [x,y]=middle((await end(wood,b)).filter(([u])=>u<.56)),[X,Y]=middle(await end(pink,b)),turn=Math.atan2(y-Y,X-x)*180/Math.PI
    // Any steeper and it hangs from his paw, one end down.
    assert.ok(X-x>.12&&turn>3&&turn<11,'at beat '+b+': '+turn.toFixed(1)+' degrees')
  }
})

test('he reaches out in one movement and is still with the last word',()=>{
  const step=1/24
  for(let b=124;b<134;b+=step){
    const jump=out(b+step)-out(b)
    assert.ok(Math.abs(jump)<.085,'at beat '+b.toFixed(2)+': '+jump.toFixed(3))
  }
  assert.ok(Math.abs(out(125))<.01&&out(130.1)>.98&&out(131)>.98&&Math.abs(out(132.4))<.01)
})

test('the town leaves the pencil in sight while he offers it, upright too',async()=>{
  const {x,y,size}=cels.offer
  for(const b of [126,127,128,129,130,131]){
    const [u,v]=middle(await pencil(b))
    for(const [W,H] of [[1920,1080],[1440,1080],[2160,1000],[1080,1920],[550,950],[390,844],[360,800]]){
      const {frame:f}=view(b,W/H),tall=W<H
      // As studio() in film.ts seats him at the wider desk.
      const X=(x+u*size+70-f.x)/f.width+.5,Y=(y+v*size+(f.duck??0)-11-f.y)/(f.width*H/W)+.5
      // Upright, the tall fir and the hill begin at the right of this.
      assert.ok(X>.1&&X<(tall?.74:.95)&&Y>.1&&Y<(tall?.83:.8),W+'x'+H+' at beat '+b+': '+X.toFixed(2)+', '+Y.toFixed(2))
    }
  }
})
