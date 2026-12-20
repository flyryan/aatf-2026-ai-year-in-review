import {test} from 'node:test'
import assert from 'node:assert/strict'
import {antenna,panels} from '../src/october/sky/craft.ts'
import {replies} from '../src/october/sky/aurora.ts'

function project(panel,[x,y]){
  const {origin:[a,b],dx,dy,xx,xy,yx,yy}=panel
  return [a+dx+xx*(x-a)+xy*(y-b),b+dy+yx*(x-a)+yy*(y-b)]
}
const close=(a,b)=>assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-8)

test('October solar arrays keep both ends of each hinge together during deployment and seeks',()=>{
  for(const side of [0,1])for(let step=0;step<150;step++){
    const t=2.6+step/100
    const wing=panels(t,side)
    assert.equal(wing.length,3)
    for(const [i,p] of wing.entries()){
      assert.ok(p.xx*p.yy-p.xy*p.yx>0)
      for(const point of p.a)close(project(p,point),i===0?point:project(wing[i-1],point))
      if(t>=3.94)for(const point of p.b)close(project(p,point),point)
    }
  }
})

test('The downlink leaves the turning dish and lands in three beats',()=>{
  close(antenna({x:493,y:284,angle:0,scale:1}),[387,353])
  close(antenna({x:73,y:119,angle:Math.PI/2,scale:.5}),[73-34.5,119-53])
  assert.deepEqual(replies,[206.8,207.62,208.44])
})
