import test from 'node:test'
import assert from 'node:assert/strict'
import {Build,metal} from '../src/astra/build.ts'
import {town,viaduct,spanning} from '../src/astra/town.ts'
import {strings} from '../src/astra/route.ts'

function check(b){
  const n=b.xyz.length/3
  assert(n>0&&Number.isInteger(n))
  assert.equal(b.pigment.length,4*n)
  assert.equal(b.normals.length,3*n)
  assert.equal(b.details.length,3*n)
  assert.equal(b.indices.length%3,0)
  for(const a of [b.xyz,b.normals,b.pigment,b.details])assert(a.every(Number.isFinite))
  assert(b.indices.every(i=>Number.isInteger(i)&&i>=0&&i<n))
  for(let k=0;k<3*n;k+=3){
    const a=b.normals
    assert(Math.abs(Math.hypot(a[k],a[k+1],a[k+2])-1)<1e-5)
  }
}

test('The city can be culled in complete, nonempty batches and has one landmark clock',()=>{
  let dial=0
  for(const b of town()){
    check(b)
    for(let j=0;j<b.xyz.length;j+=3){
      if(b.pigment[4*j/3+3]===7&&!b.details[j+2]&&b.normals[j+2]>.99)dial++
    }
  }
  assert.equal(dial,4)
  for(const b of viaduct())check(b)
  assert(strings.every(({z})=>spanning(z)))
})

test('Oblique and vertical struts keep their normals and assigned materials',()=>{
  const b=new Build(),c=metal(0xefc157)
  for(const target of [[0,2,0],[7,2,-1],[0,-2,0],[0,0,17]]){
    b.beam([0,0,0],target,.2,.4,c)
    b.rod([0,0,0],target,.12,c,17,.22)
  }
  b.bead(1,2,3,.82,1,2,c)
  check(b)
  const g=b.geometry()
  assert(g.boundingSphere.radius>8.5)
  assert(b.pigment.every((channel,i)=>i%4!==3||channel===1))
  g.dispose()
})
