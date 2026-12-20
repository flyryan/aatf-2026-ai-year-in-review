import {test} from 'node:test'
import assert from 'node:assert/strict'
import {graphiteTip,markTime,point,square} from '../src/october/sky/pencil.ts'

test('All 50 answer cells fit on the two pages, with the 49 checks in five audible bursts',()=>{
  const positions=new Set()
  for(let i=0;i<50;i++){
    const [x,y]=square(i)
    positions.add([x,y].join(','))
    assert.ok(Math.abs(x)<180&&Math.abs(x)>16&&y>=-50&&y<94)
    const stroke=markTime(i)
    if(i%10===0)assert.ok(Math.abs(stroke-[56.72,57.56,58.4,59.24,60.08][i/10])<1e-9)
    else if(i!==49)assert.ok(Math.abs(stroke-markTime(i-1)-.068)<1e-9)
    const start=point(i,0),end=point(i,1)
    assert.deepEqual(graphiteTip(stroke),start)
    if(i<49){
      assert.ok(start[0]<x&&end[0]>x&&end[1]<y)
      assert.deepEqual(graphiteTip(stroke+.045),end)
    }else{
      assert.equal(stroke,60.76)
      assert.ok(start[0]<x&&end[0]<x&&end[1]>y)
      assert.deepEqual(graphiteTip(stroke+.179),end)
    }
  }
  assert.equal(positions.size,50)
})
