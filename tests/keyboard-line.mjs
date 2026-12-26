import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {browser,written} from './lib/graphics.mjs'

// Skunky's study fades in over the keyboard, 5:41. A graphics card paints it in several passes, and at the edge of one the
// keyboard shone through as a bright line. So the two empty points that make a pass cover the picture come right behind Skunky.
browser(()=>[1600,900])
const hooks=registerHooks({load:(url,context,next)=>/\/src\/.*\.ts$/.test(url)?{format:'module',shortCircuit:true,
  source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'})}:next(url,context)})
const {compass}=await import('../src/may/compass.ts')
hooks.deregister()
const picture=()=>({complete:true,width:1600,height:900,naturalWidth:1600,naturalHeight:900})
test('Behind Skunky at the desk, the next drawing reaches across the picture',()=>{
  const some=over=>new Proxy(over,{get:(o,k)=>o[k]??=picture()}),art=some({character:some({})})
  for(const [w,h] of [[780,1688],[1080,1920],[2560,1440]])for(const t of [0,.25,3]){
    const {c,marks}=written(w,h);compass(c,w,h,t,false,art)
    const pair=marks.filter(m=>m.how==='fillRect'&&m.color==='#00000001')
    assert.deepEqual(pair.map(m=>[...m.at,m.mode,m.alpha,!!m.clipped]),[[0,0,1,1,'lighter',1,false],[w-1,h-1,1,1,'lighter',1,false]])
    const at=marks.indexOf(pair[0]),drawn=name=>marks.findIndex(m=>m.how==='drawImage'&&m.at[0]===art[name])
    assert.ok(drawn('grasp')>=0&&drawn('grasp')<at&&at<drawn('board'),'between Skunky and the board')
  }
})
