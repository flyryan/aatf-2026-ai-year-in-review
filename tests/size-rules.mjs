import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'

// Safari before 16.4 skips a whole rule whose size is written with < or > (opening.css).
test('every size in the styles is written as older browsers know it',()=>{
  const files=(dir,out=[])=>{
    for(const e of readdirSync(dir,{withFileTypes:true}))e.isDirectory()?files(dir+e.name+'/',out):/\.(css|ts|js|html)$/.test(e.name)&&out.push(dir+e.name)
    return out
  }
  const all=[...files('src/'),...readdirSync('.').filter(f=>/^(january|february|march|april|may|june|july|august|september|october|november|december)\.html$/.test(f))]
  assert.ok(all.length>100)
  const newer=/@(?:media|container)\b[^{};]*[<>][^{};]*\{|matchMedia\([^)]*[<>]/g
  assert.match('@media(400px <= width < 480px){',newer);newer.lastIndex=0
  assert.deepEqual(all.flatMap(f=>[...readFileSync(f,'utf8').matchAll(newer)].map(m=>f+' '+m[0].slice(0,90))),[])
  // Strictly wider than a ratio: whole pixels up to 40,000 fall on the same side.
  for(const [w,h,near] of [[28,25,1120001/1e6],[6,5,1200001/1e6]])for(let k=1;k<=1600;k++){
    assert.ok(w*k/(h*k)<near);const high=h*k,next=Math.floor(high*w/h)+1;assert.ok(next/high>near)
  }
})
