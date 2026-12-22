import test from 'node:test'
import assert from 'node:assert/strict'
import {parts,point,nose,edge,foldProgress} from '../src/december/fold.ts'
import {underReview} from '../src/december/arches.ts'

test('the manuscript reaches the reported page count before the review label arrives',()=>{
  assert.equal(underReview(1.12),0)
  assert.equal(underReview(4.44),896)
  for(let i=1;i<=384;i++)assert.ok(underReview(i/60)>=underReview((i-1)/60))
})
const length=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
test('the invitation partitions into one sheet without tearing at a fold',()=>{
  let area=0
  for(const f of parts){
    f.uv.forEach(([x,y],i)=>{
      const [u,v]=f.uv[(i+1)%f.uv.length]
      area+=(x*v-u*y)/2
    })
  }
  assert.ok(Math.abs(area-4*nose*edge)<1e-5)
  for(let k=0;k<=190;k++){
    const p=foldProgress(k/60),joins=new Map()
    for(const f of parts){
      for(const [i,uv] of f.uv.entries()){
        const key=uv.map(x=>Math.round(x*1e5)).join(',')
        const pos=point(f,uv,p)
        if(joins.has(key))assert.ok(length(joins.get(key),pos)<1e-5)
        joins.set(key,pos)
        const end=f.uv[(i+1)%f.uv.length]
        assert.ok(Math.abs(length(uv,end)-length(pos,point(f,end,p)))<1e-6)
        if(Math.abs(uv[0]-nose)<1e-6&&Math.abs(uv[1])<1e-6)assert.ok(length(pos,[nose,0,0])<1e-5)
      }
    }
  }
})
test('the folded dart has a keel below two symmetric wings and its nose points right',()=>{
  const points=parts.flatMap(f=>f.uv.map(v=>point(f,v)))
  const wing=points.filter(p=>p[0]<-300&&Math.abs(p[1])>80)
  assert.equal(wing.length,2)
  assert.ok(Math.abs(wing[0][1]+wing[1][1])<1e-6)
  assert.ok(wing[0][2]>90)
  assert.ok(points.every(p=>p[0]<=300.0001))
})
