import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {browser,written} from './lib/graphics.mjs'

// The marble run, 11:13 to 11:15. A graphics card lays the board and its wheels down in several passes, and the edge of one
// showed as a thin line across the table, and in the game as a line of dots beside the windmill. So the two empty points that
// make a pass cover the picture come right behind the tabletop, and again behind the wheels, the bells and the windmill.
browser(()=>[1600,900])
const hooks=registerHooks({load:(url,context,next)=>/\/src\/.*\.ts$/.test(url)?{format:'module',shortCircuit:true,
  source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'})}:next(url,context)})
const {boards}=await import('../src/august/board.ts')
hooks.deregister()
const picture={complete:true,width:1600,height:900,naturalWidth:1600,naturalHeight:900}
test('Behind the tabletop, the wheels, the bells and the windmill of the marble run, the next drawing reaches across the picture',()=>{
  for(const [w,h] of [[1280,720],[1688,780],[780,1688]])for(const t of [62,63,64]){
    const {c,marks}=written(w,h);boards(c,w,h,t,new Proxy({},{get:()=>picture}),false)
    const pair=marks.filter(m=>m.how==='fillRect'&&m.color==='#00000001')
    const both=[[0,0,1,1,'lighter',1,false],[w-1,h-1,1,1,'lighter',1,false]]
    assert.deepEqual(pair.map(m=>[...m.at,m.mode,m.alpha,!!m.clipped]),[...both,...both,...both,...both])
    const first=marks.indexOf(pair[0])
    assert.ok(first<12&&marks.slice(0,first).some(m=>m.how==='drawImage'),'right behind the tabletop, was '+first)
    const at=marks.indexOf(pair[2])
    assert.ok(at>50&&at<marks.length-20,'between the wheels and the bells')
    const [bells,mill]=[4,6].map(i=>marks.indexOf(pair[i]))
    assert.ok(bells>at+50,'behind the bells');assert.ok(mill>bells+100&&mill<marks.length-10,'behind the windmill, before the marble')
  }
})
