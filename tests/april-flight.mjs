import test from 'node:test'
import assert from 'node:assert/strict'
import {flyPast,scouts} from '../src/april/flypast.ts'
import {flightCount,flightTime,flightView,formation,planeAt,launchAt} from '../src/april/formation.ts'
import {geometry} from '../src/april/flightPaper.ts'
import {flightLabel,labelPose} from '../src/april/flightLabel.ts'

const views=[[1000,562.5],[390,844],[1110,1000],[1120,1000],[1680,620]].map(([w,h])=>flightView(w,h))

test('the two flights join January’s hundred on opposite sides of the frame',()=>{
  const counts=[[0,100],[2.4,100],[3.3,150],[4.2,200],[5.1,250],[6,300],[8,300],[9,300]]
  for(const [t,n] of counts){
    assert.equal(flightCount(t),n)
    const ids=formation(views[0],t).map(p=>p.id)
    assert.equal(ids.length,n)
    assert.equal(new Set(ids).size,n)
  }
  for(const v of views){
    const x=(id,t)=>planeAt(v,id,t).x/v.w
    assert.ok(x(100,launchAt(1))<0&&x(100,3.7)>.8)
    assert.ok(x(200,launchAt(101))>1&&x(200,5.5)<.25)
  }
})

test('the model and date roll first, each digit follows the planes and the comparison comes last',()=>{
  const pose=t=>labelPose(t,false)
  assert.deepEqual(pose(1.9),{date:0,model:0,count:100,finish:0})
  const turn=pose(2.15)
  assert.ok(turn.model>0&&turn.date>turn.model&&turn.date<1)
  assert.deepEqual(pose(2.4),{date:1,model:1,count:100,finish:0})
  assert.equal(pose(4.2).count,200)
  assert.equal(pose(6).count,300)
  assert.equal(pose(6).finish,0)
  assert.ok(pose(6.17).finish>0&&pose(6.17).finish<1)
  assert.deepEqual(pose(6.25),{date:1,model:1,count:300,finish:1})
  for(const fps of [30,60]){
    let previous=100
    for(let frame=0;frame<=9*fps;frame++){
      const t=frame/fps,{count}=pose(t)
      assert.equal(Math.floor(count+1e-8),flightCount(t))
      const step=count-previous
      assert.ok(step>=0&&step<=60/fps+1e-8)
      if(t>2.4&&t<=6)assert.ok(step>0)
      previous=count
    }
  }
})

test('reduced motion presents only the two published limits, including after a seek',()=>{
  const january=labelPose(0,false),april=labelPose(8,false)
  for(const t of [8,2.399,2.4,3.7,5,0,4.35]){
    assert.deepEqual(labelPose(t,true),t<2.4?january:april)
  }
})

test('the drums carry from 109 to 110 and 199 to 200 and reach every whole count at 60 fps',()=>{
  const stack=[],digits=[]
  const c={
    font:'',globalAlpha:1,
    save(){stack.push([this.font,this.globalAlpha])},
    restore(){[this.font,this.globalAlpha]=stack.pop()},
    translate(){},beginPath(){},rect(){},clip(){},
    scale(x,y){assert.ok(y>.05)},
    measureText(text){return {width:text.length*10}},
    fillText(text){if(this.font.startsWith('900')&&text.length===1)digits.push(text)}
  }
  const sampled=new Set(Array.from({length:217},(_,i)=>flightCount(2.4+i/60)))
  for(let n=100;n<=300;n++){
    assert.ok(sampled.has(n),'missing plane '+n)
    const local=launchAt(n-100)
    assert.ok(Math.abs(local*60-Math.round(local*60))<1e-8)
    for(const offset of [0,179,203,207]){
      digits.length=0
      flightLabel(c,28,350,false,(local+offset)-offset,false)
      assert.equal(digits.join(''),String(n))
      assert.equal(stack.length,0)
    }
  }
})

test('both paper wings fold along their creases without stretching a panel',()=>{
  const edges=[[0,1],[0,2],[0,3],[0,4],[0,5],[1,2],[1,4],[2,3],[4,5]]
  const lengths=vertices=>edges.map(([i,j])=>{
    const a=vertices[i],b=vertices[j]
    return Math.hypot(b.dx-a.dx,b.dy-a.dy,b.dz-a.dz)
  })
  for(const [id,at] of [[100,launchAt(1)],[200,launchAt(101)]]){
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
    for(let frame=0;frame<=540;frame++){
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
        if(frame===0||frame===252||frame===360)assert.ok(inFrame)
        if(frame===480||frame===540)assert.equal(inFrame,p.id!==0)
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
  for(const [a,b,n] of [[0,2.39,100],[2.4,4.19,200],[4.2,9,300]]){
    const still=formation(v,a,true)
    assert.equal(flightCount(a,true),n)
    assert.equal(still.length,n)
    formation(v,7.48)
    assert.deepEqual(formation(v,b,true),still)
  }
})

test('the flock keeps moving until a folded wing covers the change of room',()=>{
  for(let i=465;i<540;i++)assert.ok(flightTime((i+1)/60)-flightTime(i/60)>.84/60)
  for(const v of [...views,flightView(350,950),flightView(3440,1080)]){
    for(const s of scouts){
      const at=flyPast(s,s.start,v)
      assert.deepEqual(at.plane,planeAt(v,s.id,flightTime(9+s.start)))
      const out=flyPast(s,s.peak+.39,v)
      assert.ok(geometry(out.view,out.plane).every(p=>p.x>v.w))
    }
    for(const t of [-1/60,0,1/60]){
      const {view,plane}=flyPast(scouts[2],t,v)
      const q=geometry(view,plane)
      // Check all four folded panels rather than the bounding box.
      for(let u=0;u<=10;u++)for(let j=0;j<=10;j++){
        const x=v.w*u/10,y=v.h*j/10
        const side=(a,b)=>(b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x)
        const contains=([i,k])=>{
          const d=[side(q[0],q[i]),side(q[i],q[k]),side(q[k],q[0])]
          return Math.min(...d)>=0||Math.max(...d)<=0
        }
        assert.ok([[1,2],[2,3],[4,1],[5,4]].some(contains),'gap at '+[t,v.w,v.h,x,y])
      }
    }
  }
})
