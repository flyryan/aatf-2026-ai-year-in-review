import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Every pair of lids is traced from its own drawing. A lash line is a start and
// seven curves, open and shut, and both must lie on the painted eye they belong to.
const files=['october/reader','october/people/printer','september/recording','october/genie']
const list=s=>s.split(',').map(v=>+v.replace(/-rise$/,''))
for(const file of files)test(`lids of ${file}`,()=>{
  const text=readFileSync(new URL(`../src/${file}.ts`,import.meta.url),'utf8')
  const eyes=[...text.matchAll(/\{eye:'([^']+)',\s*open:\[([^\]]+)\],\s*shut:\[([^\]]+)\]/g)]
  assert.equal(eyes.length,2)
  for(const [,eye,a,b] of eyes){
    const open=list(a),shut=list(b),at=eye.match(/-?[\d.]+/g).map(Number)
    const xs=at.filter((_,i)=>i%2===0),ys=at.filter((_,i)=>i%2)
    const [left,right,top,low]=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)]
    for(const line of [open,shut]){
      assert.equal(line.length,32)
      assert.ok(line.every(Number.isFinite))
      const reach=(right-left)*.2
      line.forEach((v,i)=>assert.ok(i%2?v>top-reach&&v<low+reach:v>left-reach&&v<right+reach,`${v} lies off the eye`))
    }
    // It comes down over the whole eye.
    assert.ok(shut[7]>open[7])
    assert.ok(Math.max(...shut.filter((_,i)=>i%2))>low-(low-top)*.12)
  }
})
