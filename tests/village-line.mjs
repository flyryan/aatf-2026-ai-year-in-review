import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {browser,written} from './lib/graphics.mjs'

// The snowed-in windmill, 19:25 to 19:30. A graphics card lays the village down in several passes, and the edge of the one with
// the falling snow showed as a thin upright line in the sea. So the two empty points that make a pass cover the picture come
// right behind the moon, the snow on the ground and the windmill.
browser(()=>[1600,900])
const hooks=registerHooks({load:(url,context,next)=>/\/src\/.*\.ts$/.test(url)?{format:'module',shortCircuit:true,
  source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'})}:next(url,context)})
const {Postcard}=await import('../src/may/weather.ts')
hooks.deregister()
const picture={complete:true,width:1600,height:900,naturalWidth:1600,naturalHeight:900}
test('Behind the moon, the snow on the ground and the windmill, the next drawing reaches across the village',()=>{
  const village=new Postcard({coast:picture,plaster:picture,meadow:picture})
  for(const t of [4.6,5.5,6.8,8.2,11]){
    const {c,marks}=written(1000,700);village.c=c;village.frame(t)
    const at=marks.flatMap((m,i)=>m.how==='fillRect'&&m.color==='#00000001'?[i]:[])
    assert.deepEqual(at.map(i=>[...marks[i].at,marks[i].mode,marks[i].alpha,!!marks[i].clipped]),
      [0,1,2].flatMap(()=>[[0,0,1,1,'lighter',1,false],[999,699,1,1,'lighter',1,false]]),'at '+t)
    for(const i of [0,4])assert.equal(marks[at[i]-1].how,'drawImage','right behind a picture from another canvas, at '+t)
    assert.ok(marks.slice(at[1],at[2]).some(m=>m.how==='drawImage'),'the ground comes before the second, at '+t)
  }
})
