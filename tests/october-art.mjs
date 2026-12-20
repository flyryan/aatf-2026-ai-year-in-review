import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import sharp from 'sharp'

const json=async file=>JSON.parse(await readFile(file,'utf8'))
test('October keeps the reference paintings separate from the film’s transparent actors and sets',async()=>{
  const {masters,totalUSD}=await json('art/october/usage.json')
  assert.equal(totalUSD,Number(masters.reduce((sum,m)=>sum+m.costUSD,0).toFixed(8)))
  assert.equal(new Set(masters.map(m=>m.name)).size,masters.length)
  for(const m of masters){
    const slug=m.name.replace(/^october-/,'')
    const proof=['overture','toccata'].includes(slug)
    assert.equal(m.provider,'OpenRouter')
    assert.equal(m.model,'google/gemini-nano-banana-3')
    assert.match(m.sha256,/^[0-9a-f]{64}$/)
    const spec=await json('art/briefs/'+m.name+'.json')
    assert.equal(spec.transparent,m.alpha)
    const width=proof?1000:Math.min(spec.width,m.width)
    for(const ext of proof?['webp']:['webp','avif']){
      const f=(proof?'art/':'public/')+'october/'+slug+'.'+ext
      const meta=await sharp(f).metadata()
      assert.equal(meta.hasAlpha,m.alpha,f)
      assert.equal(meta.width,width,f)
      assert.equal(meta.height,Math.round(m.height*width/m.width),f)
      if(m.alpha){
        const buffer=await sharp(f).resize(80,80).extractChannel('alpha').raw().toBuffer()
        assert.ok(buffer.slice(0,80).every(x=>x<10)&&buffer.some(x=>x>245),f)
      }
    }
  }
})
