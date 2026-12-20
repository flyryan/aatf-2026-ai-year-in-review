import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import sharp from 'sharp'

const json=async path=>JSON.parse(await readFile(path,'utf8'))
test('October sky layers match the proof, receipts, alpha and original aspect in both player formats',async()=>{
  const {masters,totalUSD}=await json('art/october/sky-usage.json')
  assert.equal(totalUSD,Number(masters.reduce((sum,m)=>sum+m.costUSD,0).toFixed(8)))
  assert.equal(new Set(masters.map(m=>m.name)).size,masters.length)
  assert.equal(masters[0].name,'october-sky-atlas')
  for(const m of masters){
    const spec=await json('art/briefs/'+m.name+'.json')
    assert.equal(m.provider,'OpenRouter')
    assert.equal(m.model,'google/gemini-nano-banana-3')
    assert.match(m.sha256,/^[0-9a-f]{64}$/)
    assert.equal(m.alpha,spec.transparent)
    const proof=m===masters[0],slug=m.name.slice('october-'.length)
    const base=(proof?'art/':'public/')+'october/'+slug
    const width=proof?1000:Math.min(m.width,spec.width)
    for(const ext of proof?['webp']:['webp','avif']){
      const file=base+'.'+ext
      const meta=await sharp(file).metadata()
      assert.equal(meta.width,width,file)
      assert.equal(meta.height,Math.round(m.height*width/m.width),file)
      assert.equal(meta.hasAlpha,m.alpha,file)
      if(slug==='sky-dome'){
        // The Milky Way is behind the movable roof. An opaque export would hide it.
        const centre=await sharp(file).extract({left:width/2-32,top:width/2-32,width:64,height:64})
          .extractChannel('alpha').raw().toBuffer()
        assert.ok(centre.every(a=>a<16),file)
      }
    }
  }
})
