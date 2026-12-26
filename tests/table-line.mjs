import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {browser,written} from './lib/graphics.mjs'

// The witness table, 26:25. The room and the boards go down row by row, and a graphics card left the lowest row of the
// picture see-through. So the two empty points that make a pass cover the picture come right behind the last board.
browser(()=>[1600,900])
const hooks=registerHooks({load:(url,context,next)=>/\/src\/.*\.ts$/.test(url)?{format:'module',shortCircuit:true,
  source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'})}:next(url,context)})
const {testify,landing}=await import('../src/december/witness.ts'),{stage}=await import('../src/december/stage.ts')
hooks.deregister()
const picture={complete:true,width:1600,height:900,naturalWidth:1600,naturalHeight:900}
test('Behind the boards of the table, the next drawing reaches across the picture',()=>{
  for(const [w,h] of [[1920,1080],[2560,1440],[1080,1920]])for(const t of [.02,.5,landing-.1]){
    const {c,marks}=written(w,h);testify(stage(c,w,h,t,new Proxy({},{get:()=>picture})),{zoom:1.03,turn:.048,x:-303,y:-267},()=>{})
    const pair=marks.filter(m=>m.how==='fillRect'&&m.color==='#00000001')
    assert.deepEqual(pair.map(m=>[...m.at,m.mode,m.alpha,!!m.clipped]),[[0,0,1,1,'lighter',1,false],[w-1,h-1,1,1,'lighter',1,false]])
    const before=marks[marks.indexOf(pair[0])-1]
    assert.equal(before.how,'drawImage','the boards come right before')
  }
})
