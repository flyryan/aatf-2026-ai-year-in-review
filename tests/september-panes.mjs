import assert from 'node:assert/strict'
import test from 'node:test'
import sharp from 'sharp'
import {panes,towerScale} from '../src/september/panes.ts'
import {gallery} from '../src/september/carriage.ts'

test('the first window holds alone, then twenty-five light up in order',()=>{
  assert.equal(panes.length,26)
  assert.equal(panes[0].on,110.53)
  assert.ok(panes[1].on-panes[0].on>1.3)
  assert.ok(panes.at(-1).on<114.4)
  for(let j=2;j<panes.length;j++)assert.ok(Math.abs(panes[j].on-panes[j-1].on-.104)<1e-6)
})

test('the 26 fill the lowest storeys in view and leave seven dark ones above',()=>{
  // Ten windows to a storey, ten storeys in the wide picture when the camera holds.
  const storeys=[[862,922],[766,837],[681,748]].map(([top,sill])=>panes.filter(p=>p.sill>top&&p.sill<=sill+1).length)
  assert.deepEqual(storeys,[8,10,8])
  const {top,width}=gallery(1280,720,114.5),from=top/towerScale-100,until=(top+width*.5625)/towerScale-100
  assert.ok(from<250&&until>Math.max(...panes.map(p=>p.sill)))
  assert.ok((Math.min(...panes.map(p=>p.y))-from)/(until-from)>.6)
})

// Overlay the actual masks on the two delivered paintings. The glass is
// dark blue, the mullions and rail have a much warmer red channel.
for(const format of ['webp','avif'])test('all 26 lights are recessed behind the '+format+' balcony rails',async()=>{
  const w=620,h=910
  const rgb=await sharp('public/september/tower.'+format)
    .resize(2060).extract({left:1150,top:100,width:w,height:h}).removeAlpha().raw().toBuffer()
  const masks=panes.map(({glass},i)=>'<path d="'+glass+'" fill="rgb('+(8*i+8)+',0,0)"/>')
  const alpha=await sharp(Buffer.from('<svg width="620" height="910">'+masks.join('')+'</svg>')).ensureAlpha().raw().toBuffer()
  const size=new Uint32Array(26),stone=new Uint32Array(26)
  for(let i=0;i<w*h;i++){
    if(alpha[i*4+3]<250)continue
    const j=Math.round(alpha[i*4]/8)-1
    size[j]++
    if(rgb[i*3]>95&&rgb[i*3]>rgb[i*3+2]+24)stone[j]++
  }
  for(let j=0;j<26;j++){
    assert.ok(size[j]>160)
    assert.ok(stone[j]/size[j]<.01,'pane '+j+' overlaps '+stone[j]+' of '+size[j]+' pixels')
  }
})
