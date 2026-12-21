import test from 'node:test'
import assert from 'node:assert/strict'
import {caseAt,foldAt,matched} from '../src/october/people/diagnosis.ts'

test('Questions, tests and scores all come from the matched cases in Science table S13',()=>{
  assert.equal(matched.cases,56)
  assert.deepEqual(matched.doctors,{questions:8.4,tests:12.1,accuracy:36.1})
  assert.deepEqual(matched.panel,{questions:29.1,tests:7.7,accuracy:82.1})
  assert.deepEqual([matched.doctors,matched.panel].map(row=>Math.round(row.accuracy)),[36,82])
})

test('The folder shows the workup before the results and holds each pair across direct seeks',()=>{
  const keys=['questions','tests','turn','doctors','panel']
  const marks=[141.1,142.4,144.84,145.8,147]
  for(let i=0;i<keys.length;i++){
    const frame=caseAt(marks[i])
    assert.deepEqual(keys.map(k=>frame[k]),keys.map((_,j)=>Number(j<=i)))
  }
  assert.deepEqual(caseAt(148.2),caseAt(150.82))
  assert.ok(Math.abs(caseAt(144.37).turn-.5)<1e-10)
  assert.deepEqual(caseAt(143.9),caseAt(142.4))
  assert.deepEqual(caseAt(138),{questions:0,tests:0,turn:0,doctors:0,panel:0})
})

test('The page keeps its size and meets the stationary sheet along the whole moving crease',()=>{
  let previous=382
  for(let i=0;i<=120;i++){
    const {top,bottom,xx,xy,yy,dx,dy}=foldAt(i/120)
    assert.ok(top<=previous&&bottom<=top)
    previous=top
    assert.ok(Math.abs(xx*yy-xy*xy+1)<1e-10)
    assert.ok(Math.abs(xx*xx+xy*xy-1)<1e-10)
    for(const [x,y] of [[top,0],[bottom,356]]){
      assert.ok(Math.abs(xx*x+xy*y+dx-x)<1e-9)
      assert.ok(Math.abs(xy*x+yy*y+dy-y)<1e-9)
    }
  }
  assert.ok(Math.abs(previous)<1e-10)
})
