import test from 'node:test'
import assert from 'node:assert/strict'
import {flightCount,flightView,formation,planeAt} from '../src/april/formation.ts'
import {geometry} from '../src/april/flightPaper.ts'

const views=[[1000,562.5],[390,844],[1110,1000],[1120,1000],[1680,620]].map(([w,h])=>flightView(w,h))

test('the two flights join January’s hundred on opposite sides of the frame',()=>{
  const counts=[[0,100],[2.4,100],[3.05,150],[3.7,200],[4.35,250],[5,300],[8,300]]
  for(const [t,n] of counts){
    assert.equal(flightCount(t),n)
    const ids=formation(views[0],t).map(p=>p.id)
    assert.equal(ids.length,n)
    assert.equal(new Set(ids).size,n)
  }
  for(const v of views){
    const x=(id,t)=>planeAt(v,id,t).x/v.w
    assert.ok(x(100,2.413)<0&&x(100,3.7)>.8)
    assert.ok(x(200,3.713)>1&&x(200,5)<.25)
  }
})

test('both paper wings fold along their creases without stretching a panel',()=>{
  const edges=[[0,1],[0,2],[0,3],[0,4],[0,5],[1,2],[1,4],[2,3],[4,5]]
  const lengths=vertices=>edges.map(([i,j])=>{
    const a=vertices[i],b=vertices[j]
    return Math.hypot(b.dx-a.dx,b.dy-a.dy,b.dz-a.dz)
  })
  for(const [id,at] of [[100,2.413],[200,3.713]]){
    const shape=t=>geometry(views[0],planeAt(views[0],id,t))
    const open=shape(at),flat=lengths(open)
    for(let i=1;i<=24;i++){
      const edges=lengths(shape(at+i/60))
      assert.ok(edges.every((d,j)=>Math.abs(d-flat[j])<1e-9))
    }
    const spread=([,,,a,,b])=>Math.hypot(b.dx-a.dx,b.dy-a.dy,b.dz-a.dz)
    assert.ok(spread(open)>1.2&&spread(shape(at+.4))<.88)
  }
})

test('planes bank continuously, clear the text and stay in front of the lens',()=>{
  for(const v of views){
    let last=[]
    const scratch=geometry(v,planeAt(v,0,0))
    for(let frame=0;frame<=480;frame++){
      const current=formation(v,frame/60)
      for(const p of current){
        const q=last[p.id]
        if(q){
          assert.ok((p.x-q.x)*Math.cos(p.angle)+(p.y-q.y)*Math.sin(p.angle)>0)
          assert.ok(Math.cos(p.angle-q.angle)>Math.cos(13*Math.PI/180))
          assert.ok(Math.abs(p.pitch-q.pitch)<.15&&Math.abs(p.bank-q.bank)<.12)
        }
        let inFrame=false
        for(const point of geometry(v,p,scratch)){
          assert.ok(point.dz*p.span+v.focal>0&&Number.isFinite(point.x+point.y))
          if(point.x>=0&&point.x<v.w){
            assert.ok(v.mobile?point.y>=.3*v.h:point.y>=.5*v.h||point.x>=.4*v.w)
            if(point.y>=0&&point.y<v.h)inFrame=true
          }
        }
        if(frame===0||frame===222||frame===300)assert.ok(inFrame)
        if(frame===480)assert.equal(inFrame,p.id!==0)
      }
      last=current
    }
    const lead=geometry(v,planeAt(v,0,7.48))
    assert.ok(lead[0].x>v.w&&lead.some(q=>q.x<v.w*.5))
    assert.ok(geometry(v,planeAt(v,0,7.7)).every(q=>q.x>v.w))
  }
})

test('reduced motion holds one composition per hundred, including on reverse seeks',()=>{
  const v=views[1]
  for(const [a,b,n] of [[0,2.39,100],[2.4,3.69,200],[3.7,8,300]]){
    const still=formation(v,a,true)
    assert.equal(flightCount(a,true),n)
    assert.equal(still.length,n)
    formation(v,7.48)
    assert.deepEqual(formation(v,b,true),still)
  }
})
