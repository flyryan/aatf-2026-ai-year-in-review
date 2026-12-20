import test from 'node:test'
import assert from 'node:assert/strict'
import {pennant,origins,timeFor,center} from '../src/october/ribbons.ts'
import {change,folioPose,fabric} from '../src/october/folio.ts'

test('one volume leads the other 49, each ribbon anchored to its own spine',()=>{
  assert.equal(origins.length,50)
  assert.equal(new Set(origins.map(o=>o.join(','))).size,50)
  assert.equal(timeFor(center),194.95)
  assert.equal(origins.filter((_,i)=>pennant(i,195.55,0).out>0).length,1)
  for(const [i,[x,y]] of origins.entries()){
    for(let t=194.91;t<202.93;t+=.17){
      const p=pennant(i,t,0)
      assert.equal(x,p.x)
      assert.equal(y,p.y)
    }
    const {out,y:tip}=pennant(i,199.75,1)
    assert.equal(out,1)
    assert.ok(tip>y&&tip<744)
  }
})
test('the cover hides the switch to Skunky’s desk even on a wide or tall display',()=>{
  for(const [w,h] of [[320,768],[393,873],[1024,822],[1024,576],[2160,820]]){
    for(const t of [change-.02,change,change+.02]){
      const {x,y,unit,ratio}=folioPose(w,h,t)
      assert.ok(x-82*unit*ratio<0&&x+82*unit*ratio>w)
      assert.ok(y-104*unit<0&&y+104*unit>h)
    }
    for(const t of [204.1,204.7,205.3]){
      const [x,y]=fabric(w,h,t,0)
      assert.ok(x>.36*w&&x<.77*w&&y>.45*h)
    }
  }
})
