import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import sharp from 'sharp'
const read=async path=>JSON.parse(await readFile(path,'utf8'))
test('November’s last movement uses ten matching pairs of painted plates and transparent cels',async()=>{
  const {masters,totalUSD}=await read('art/november/flight-art.json')
  assert.equal(totalUSD,Number(masters.reduce((s,r)=>s+r.costUSD,0).toFixed(8)))
  const names=masters.map(m=>m.name.slice('november-'.length))
  assert.deepEqual(names.sort(),['evening-room','gamer','headland','lab','links','margherita','mill-house','pizzeria','plinth','switchboard'])
  for(const m of masters){
    const brief=await read('art/briefs/'+m.name+'.json')
    assert.match(m.sha256,/^[a-f0-9]{64}$/)
    assert.equal(m.alpha,brief.transparent)
    assert.equal(m.provider,'OpenRouter')
    assert.equal(m.model,'google/gemini-nano-banana-3')
    for(const ext of ['webp','avif']){
      const path='public/november/finale/'+m.name.slice('november-'.length)+'.'+ext
      const {width,height,hasAlpha}=await sharp(path).metadata()
      assert.deepEqual([width,height,hasAlpha],[m.width,m.height,m.alpha],path)
      if(m.alpha){
        // A flattened player, pizza or windmill would cover the animation behind it.
        const mask=await sharp(path).resize(40,40).extractChannel('alpha').raw().toBuffer()
        if(m.name==='november-pizzeria'){
          for(const u of [10,30])for(const v of [10,30])assert.ok(mask[u+40*v]>241,path)
          for(const u of [19,20])for(let v=0;v<40;v++)assert.ok(mask[u+40*v]<19&&mask[v+40*u]<19,path)
        }else assert.ok(mask[0]<10&&mask[39]<10&&mask[820]>241,path)
      }
    }
  }
})
