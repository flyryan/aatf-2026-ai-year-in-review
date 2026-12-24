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

test('the desk top seen from above is on record with its brief and its size',async()=>{
  const {masters:[m,...rest],totalUSD}=await json('art/october/desk-usage.json')
  const {model,transparent,size}=await json('art/briefs/october-worktop.json')
  assert.equal(rest.length,0);assert.equal(totalUSD,m.costUSD)
  assert.equal(m.name,'october-worktop');assert.equal(m.model,model);assert.equal(m.alpha,transparent)
  assert.equal(size,m.width+'x'+m.height);assert.match(m.sha256,/^[0-9a-f]{64}$/)
  for(const ext of ['webp','avif']){
    const {width,height,hasAlpha}=await sharp('public/october/worktop.'+ext).metadata()
    assert.deepEqual([width,height,hasAlpha],[m.width,m.height,false])
  }
})
