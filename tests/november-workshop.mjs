import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import sharp from 'sharp'

const json=async file=>JSON.parse(await readFile('art/november/workshop/'+file+'.json','utf8'))
test('Workshop sets have verified OpenRouter receipts and both playback formats',async()=>{
  const {masters,totalUSD}=await json('usage')
  assert.equal(totalUSD,Number(masters.reduce((a,b)=>a+b.costUSD,0).toFixed(8)))
  assert.equal(masters.length,new Set(masters.map(m=>m.name)).size)
  for(const m of masters){
    const spec=await json(m.name)
    assert.equal(m.provider,'OpenRouter')
    assert.equal(m.model,'google/gemini-nano-banana-3')
    assert.match(m.sha256,/^[a-f0-9]{64}$/)
    for(const ext of ['avif','webp']){
      const path='public/november/workshop/'+m.name+'.'+ext
      const im=await sharp(path).metadata()
      assert.equal(im.width,spec.width,path)
      assert.equal(im.height,Math.round(m.height*im.width/m.width),path)
      assert.equal(im.hasAlpha,spec.transparent,path)
    }
  }
})
