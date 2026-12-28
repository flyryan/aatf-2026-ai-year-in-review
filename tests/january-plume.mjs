// Site 1:41.7: five pictures in a row took Safari 15 to 17 ms, because numbers that had stood at 0 or 1 began to move.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

test('what the plume counts with for every point comes from an array that holds no whole numbers',()=>{
  const s=readFileSync('src/january/plume.ts','utf8'),loop=s.slice(s.indexOf('private light('),s.indexOf('  draw(c:C'))
  assert.match(s,/private dials=new Float64Array\(/)
  for(const name of ['thin','shuffle','drift','turbulent','cover'])assert.match(loop,new RegExp('[ ,]'+name+'=this\\.dials\\['),name)
  assert.match(loop,/for\(let j=1;/);assert.doesNotMatch(s.slice(s.indexOf('  draw(c:C')),/for\(let j=/)
})
