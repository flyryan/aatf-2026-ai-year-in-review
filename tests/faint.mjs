import test from 'node:test'
import assert from 'node:assert/strict'
import {faintless,least,seen} from '../src/overture/faint.ts'

test('An opacity nobody can see counts as nothing',()=>{
  // Half a step of 255 is the least a pixel can show.
  assert.ok(least<.5/255/60)
  // What Safari takes for full.
  for(const alpha of [3.2e-8,1e-6,1.4e-5])assert.equal(seen(alpha),0)
  for(const alpha of [0,least,.0001,.5,1])assert.equal(seen(alpha),alpha)
})
test('Safari’s canvas leaves such an opacity out and keeps every other',()=>{
  class Canvas{now=1;get globalAlpha(){return this.now}set globalAlpha(v){this.now=v}}
  faintless([Canvas])
  const c=new Canvas()
  c.globalAlpha*=.4;assert.equal(c.globalAlpha,.4)
  c.globalAlpha*=1e-5;assert.equal(c.globalAlpha,0)
  c.globalAlpha=1;assert.equal(c.globalAlpha,1)
})
