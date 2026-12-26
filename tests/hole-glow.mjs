import assert from 'node:assert/strict'
import test from 'node:test'
import {browser,written} from './lib/graphics.mjs'
import {cosmos} from '../src/november/crossing/cosmos.ts'

// Around November's black hole, 21:28 to 21:32, the brightest strands glow. One wide line for the glow showed its round ends
// on the black. In front of the black it is made of three widths now, which together are as strong as the one was.
browser(()=>[1600,900])
const picture={complete:true,width:1600,height:900,naturalWidth:1600,naturalHeight:900}
test('The glow of a strand fades out in steps and keeps its strength',()=>{
  for(const t of [76.6,78.2,79.6]){
    const {c,marks}=written(1920,1080);cosmos(c,1920,1080,t,new Proxy({},{get:()=>picture}))
    const hole=marks.findIndex(m=>m.how==='stroke'&&m.color==='#ffdda5'&&m.width===1.31),strands=new Map()
    assert.ok(hole>0,'the black is there')
    for(const m of marks.slice(hole+1))if(m.how==='stroke'&&m.mode==='screen')strands.set(m.at[0],[...strands.get(m.at[0])??[],m])
    const glowing=[...strands.values()].filter(all=>all.length>1)
    assert.ok(glowing.length>40,'strands that glow at '+t)
    for(const [core,...glow] of glowing){
      const light=core.alpha*.074/.63
      assert.ok(Math.max(...glow.map(m=>m.alpha))<light*.35,'no hard edge at '+t)
      const strength=glow.reduce((s,m)=>s+m.alpha*m.width,0)/(light*core.width*10)
      assert.ok(Math.abs(strength-1)<.005,`as strong as one line of ten times the width: ${strength.toFixed(3)} at ${t}`)
    }
  }
})
