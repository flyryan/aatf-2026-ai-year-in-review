import assert from 'node:assert/strict'
import test from 'node:test'
import {impact,lidView,radius,release,retrieve,skirt} from '../src/september/reach.ts'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} vs ${b}`)

test('the lid shows its exterior at rest and turns edge on before revealing the gasket',()=>{
  const at=t=>lidView(retrieve(t).lid)
  for(const t of [170.5,174]){
    near(at(t).angle,0)
    near(at(t).depth,9)
    near(at(t).cap,-8)
  }
  for(const t of [release,impact]){
    assert.equal(at(t).cap,0)
    assert.ok(at(t).depth < -radius*.48)
  }
  let turns=0
  for(let frame=1;frame<=180;frame++){
    const t=171+frame/60
    const a=at(t-1/60),b=at(t)
    if((a.depth<0)!==(b.depth<0))turns++
  }
  assert.equal(turns,2)
})

test('both pins stay fixed and the metal wall is thickest when the lid turns edge on',()=>{
  const closed=lidView(0)
  for(let step=0;step<=120;step++){
    const {point,angle,wall,depth}=lidView(step/120)
    for(const end of [-3,3]){
      assert.deepEqual(point(radius,end,0),closed.point(radius,end,0))
    }
    const [x,y]=point(0,0,0),[u,v]=point(0,0,skirt)
    const cs=Math.cos(angle),sn=Math.sin(angle)
    near(u-x,wall*sn)
    near(v-y,-wall*cs)
    near((wall/skirt)**2+(depth/radius)**2,1)
    assert.ok(wall>7)
    // Check the painted ellipse against the actual rotating metal rim.
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      const [px,py]=point(radius*Math.cos(a),radius*Math.sin(a),0)
      const along=(px-x)*cs+(py-y)*sn
      const height=(py-y)*cs-(px-x)*sn
      near((along/radius*depth)**2+height**2,depth**2)
    }
  }
})
