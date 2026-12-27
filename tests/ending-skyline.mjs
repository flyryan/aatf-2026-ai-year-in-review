// The river below July's painted city, after the sun in `music`: towers, bridge and lights lie in
// it below the waterline they stand on, and no straight edge cuts them off.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
const [W,H]=[1000,429]
const at=(await sharp('public/ending/music/skyline.webp').resize(W,H,{fit:'fill'}).removeAlpha().raw().toBuffer())
const seen=(x,y)=>[...at.subarray((Math.round(y)*W+Math.round(x))*3,(Math.round(y)*W+Math.round(x))*3+3)]
const world=readFileSync(new URL('../src/ending/music/world.ts',import.meta.url),'utf8')

test('The water reaches up to the quays, above the line where the river itself begins',()=>{
  for(const [x,y] of [[350,243],[420,240],[530,236],[700,241],[530,300],[100,330]])assert.ok(seen(x,y)[1]>225,x+','+y+' '+seen(x,y))
  for(const [x,y] of [[60,235],[250,232],[350,230],[464,228],[603,228],[900,235]])assert.ok(seen(x,y)[1]<30,x+','+y+' '+seen(x,y))
})

test('Towers and the bridge lie in the river as long as they are high, and the sky beside them',()=>{
  // Where each stands, the line it stands on, a place in it and one in the sky next to it.
  for(const [name,x,line,high,beside] of [['the tallest tower',196,244,100,140],['the tower with the arches',306,239.5,90,325],['the clock tower',871,244,90,908]]){
    assert.ok(seen(x,line-high)[0]<60,name+' stands')
    assert.ok(seen(x,line+high)[0]<90,name+' in the water '+seen(x,line+high))
    assert.ok(seen(beside,line+high+20)[0]>200,'sky beside '+name+' '+seen(beside,line+high+20))
  }
  assert.ok(seen(464,262)[0]<seen(530,262)[0]-120,'the pier of the bridge '+seen(464,262)+' and the sky in its span '+seen(530,262))
})

test('The lights go on below the line where they used to stop',()=>{
  let lights=0
  for(let x=100;x<460;x++)for(let y=248;y<275;y++)if(seen(x,y)[2]>90)lights++
  assert.ok(lights>300,lights+' places')
})

test('Both the city and the river ask it once the sun goes down, and not before',()=>{
  assert.equal(world.match(/late_\(/g).length,3)
  assert.match(world,/if\(down>0\.\)c=mix\(c,late_\(/)
  assert.match(world,/if\(wet>0\.\)dim=mix\(dim,late_\(/)
})
