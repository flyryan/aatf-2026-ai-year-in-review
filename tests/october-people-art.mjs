import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import sharp from 'sharp'

const json=async path=>JSON.parse(await readFile(path,'utf8'))
test('October people shots retain their illustration receipts and matching player encodings',async()=>{
  const {masters,totalUSD}=await json('art/october/people-usage.json')
  assert.equal(totalUSD,Number(masters.reduce((sum,m)=>sum+m.costUSD,0).toFixed(8)))
  assert.equal(new Set(masters.map(m=>m.name)).size,masters.length)
  assert.equal(masters[0].name,'october-people-roomtone')
  for(const m of masters){
    const spec=await json('art/briefs/'+m.name+'.json')
    assert.equal(m.provider,'OpenRouter')
    assert.equal(m.model,'google/gemini-nano-banana-3')
    assert.equal(m.alpha,spec.transparent)
    assert.match(m.sha256,/^[\da-f]{64}$/)
    const name=m.name.slice('october-'.length),mock=name==='people-roomtone'
    const file=(mock?'art/':'public/')+'october/'+name
    const w=mock?1000:Math.min(m.width,spec.width)
    for(const ext of mock?['webp']:['webp','avif']){
      const image=await sharp(file+'.'+ext).metadata()
      assert.equal(image.width,w,name)
      assert.equal(image.height,Math.round(m.height*w/m.width),name)
      assert.equal(image.hasAlpha,m.alpha,name)
    }
  }
})
