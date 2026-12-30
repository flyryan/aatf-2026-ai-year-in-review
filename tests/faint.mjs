import test from 'node:test'
import assert from 'node:assert/strict'
import {faintless,least,legible,seen} from '../src/overture/faint.ts'

test('An opacity nobody can see counts as nothing',()=>{
  // Half a step of 255 is the least a pixel can show.
  assert.ok(least<.5/255/60)
  // What Safari takes for full.
  for(const alpha of [3.2e-8,1e-6,1.4e-5])assert.equal(seen(alpha),0)
  for(const alpha of [0,least,.0001,.5,1])assert.equal(seen(alpha),alpha)
})
test('Safari’s canvas leaves such an opacity out and keeps every other',()=>{
  class Canvas{now=1;fillText(){}strokeText(){}get globalAlpha(){return this.now}set globalAlpha(v){this.now=v}}
  faintless([Canvas])
  const c=new Canvas()
  c.globalAlpha*=.4;assert.equal(c.globalAlpha,.4)
  c.globalAlpha*=1e-5;assert.equal(c.globalAlpha,0)
  c.globalAlpha=1;assert.equal(c.globalAlpha,1)
})
test('Safari is asked for a word only once it can be seen',()=>{
  const written=[]
  class Canvas{globalAlpha_=1;get globalAlpha(){return this.globalAlpha_}set globalAlpha(v){this.globalAlpha_=v}fillText(...a){written.push(a)}strokeText(...a){written.push(a)}}
  faintless([Canvas])
  const c=new Canvas()
  assert.ok(legible<.5/255)
  for(const alpha of [0,1e-6,.0009]){c.globalAlpha=alpha;c.fillText('April',1,2);c.strokeText('April',1,2)}
  assert.deepEqual(written,[])
  c.globalAlpha=legible;c.fillText('April',1,2,3);c.strokeText('April',1,2)
  assert.deepEqual(written,[['April',1,2,3],['April',1,2]])
})
