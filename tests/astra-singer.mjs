import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {singer,eye,jointCount} from '../src/astra/body.ts'

test('The compact whale has closed outward shells, even at the tips after quantizing',()=>{
  const mesh=singer()
  const {position,normal,guide}=mesh.attributes
  assert(position.count<65535)
  assert.equal(position.count,guide.count)
  const p=i=>new Vector3().fromBufferAttribute(position,i)
  const n=i=>new Vector3().fromBufferAttribute(normal,i)
  const volumes=new Map(),borders=new Map()
  const edge=(a,b)=>{
    const key=Math.min(a,b)*65536+Math.max(a,b)
    const [count,orientation]=borders.get(key)??[0,0]
    borders.set(key,[count+1,orientation+Math.sign(b-a)])
  }
  for(let i=0;i<mesh.index.count;i+=3){
    const [u,v,w]=mesh.index.array.subarray(i,i+3)
    const part=guide.getX(u),a=p(u),b=p(v),c=p(w)
    const face=b.clone().sub(a).cross(c.clone().sub(a))
    assert(face.length()>1e-10)
    for(const j of [u,v,w]){
      assert.equal(guide.getX(j),part)
      assert(guide.getW(j)>=0&&guide.getW(j)<=jointCount-1)
      assert(face.dot(n(j))>0,`inverted surface in part ${part}`)
    }
    edge(u,v);edge(v,w);edge(w,u)
    volumes.set(part,(volumes.get(part)??0)+a.dot(b.cross(c))/6)
  }
  for(const [count,orientation] of borders.values())assert(count===2&&!orientation)
  assert.equal(volumes.size,11)
  assert([...volumes.values()].every(n=>n>0))
  assert(Math.abs(volumes.get(1)-volumes.get(2))<1e-6)
  assert(eye.z>1&&eye.x>3.2)
  mesh.dispose()
})
