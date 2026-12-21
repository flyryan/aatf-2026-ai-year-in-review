import test from 'node:test'
import assert from 'node:assert/strict'
import model from '../art/windmill/sections.json' with {type:'json'}
import {CUP,MILL,drive,neighbors} from '../src/windmill/puzzle.ts'
import {sequence,sample,still} from '../src/windmill/replay.ts'
import {center,crossing,marbleLens,pitch,plane,project,rise,sections,wheelPose} from '../src/windmill/geometry.ts'
import {direction} from '../src/windmill/rolling.ts'
import {bellPose} from '../src/windmill/bells.ts'
import {tapPoint} from '../src/windmill/guide.ts'
import {at,cuts,overlap,revealAt} from '../src/september/timing.ts'
import {position} from '../src/windmill/film.ts'
import cues from '../art/windmill/cues.json' with {type:'json'}

const near=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,`${a} vs ${b}`)
const same=(a,b)=>a.forEach((n,i)=>near(n,b[i]))
const turn=Math.PI/2

test('September shows the marble at the November starting point before the page opens',()=>{
  const book=cuts.indexOf(at.fermat)
  const last=cues.september.at(-1)
  const arrival=last.at+last.duration
  assert.ok(revealAt[book]-arrival>=.1)
  assert.ok(cuts[book]+overlap[book]-revealAt[book]>1)
  for(const t of [arrival,revealAt[book],at.fermat]){
    const landed=position('september',t)
    assert.deepEqual(landed.state,position('november',0).state)
    assert.equal(landed.move,undefined)
  }
})

test('the Blender tray, lip heights and tap centers share one orthographic projection',()=>{
  const [a,b,c,d]=plane
  near(a*b+c*d,0)
  near(a*a+c*c,b*b+d*d+rise*rise)
  near(Math.hypot(a,c)*model.glass,marbleLens(still(sequence[0].before)).r)
  near(model.ballZ*rise,13.02)
  for(const kind of ['arm','bridge','launch']){
    for(const side of ['Left','Right']){
      const lip=sections[kind+side]
      near(lip.top,sections.seat.top)
      const seam=lip.xy.filter(p=>Math.abs(Math.hypot(...p)-pitch/2)<.001)
      const edge=Math.min(...seam.map(([,y])=>Math.abs(y)))
      near(Math.hypot(model.ballZ-lip.top,edge),model.glass,.0001)
    }
  }
  for(const step of sequence){
    const lens=marbleLens(still(step.before))
    const glass=step.before.at===CUP || step.move==='turn'
    same(tapPoint(step),glass?[lens.x,lens.y]:center(step.move))
  }
})

test('all rails terminate on their swept circle and meet the fixed spans along their tangent',()=>{
  for(const suffix of ['Bed','Left','Right']){
    const arm=sections['arm'+suffix].xy
    for(const point of arm)assert.ok(Math.hypot(...point)<=pitch/2+.0001)
    for(const span of ['bridge','launch']){
      const joint=sections[span+suffix].xy[0]
      same(arm[1],joint)
    }
  }
  for(const [x,y] of model.bridge){
    const t=x/(model.mill[0]-pitch)
    same(crossing(t),project(pitch+x,-pitch+y))
  }
  same(crossing(0),center(2))
  same(crossing(1),center(MILL))
  const seam=pitch/2/(model.mill[0]-pitch)
  const tangent=direction({...still(sequence.at(-1).before),move:MILL,progress:seam})
  near(tangent[0],model.right[0]/Math.hypot(model.right[0],model.down[0]),.002)
  for(const step of sequence.filter(s=>s.move!=='turn')){
    const f=sample(step,step.duration/2)
    near(Math.hypot(...direction(f)),1)
    if(step.move===MILL)continue
    const [a,b]=direction(f),[x,y]=direction({...f,next:f.state,state:f.next})
    near(a,-x)
    near(b,-y)
  }
})

test('only the loaded clutch engages its neighbors, with no change of pitch on a turn',()=>{
  const thick=sections.crown.top-sections.crown.bottom
  assert.ok(model.lift>thick)
  assert.equal(model.teeth/4,7)
  for(const step of sequence.filter(s=>s.move==='turn')){
    for(let frame=0;frame<=20;frame++){
      const f=sample(step,step.duration*frame/21)
      for(const [i,row] of neighbors.entries()){
        const pose=wheelPose(f,i)
        near(pose.angle,turn*(step.before.wheels[i]+drive(step.before.at,i)*f.progress))
        for(const j of row){
          if(j<0)continue
          const other=wheelPose(f,j)
          if(i===step.before.at||j===step.before.at){
            near(pose.height,other.height)
            near(Math.cos(model.teeth*(pose.teeth+other.teeth)),-1)
          }else assert.ok(Math.abs(pose.height-other.height)>thick)
        }
      }
    }
  }
})

function distance([x,y],[a,b],[u,v]){
  const dx=u-a,dy=v-b
  const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)))
  return Math.hypot(x-a-t*dx,y-b-t*dy)
}

test('the exported opposing tooth flanks mesh without crossing across one full tooth pitch',()=>{
  const width=2*Math.PI/model.teeth
  function turns(a,offset){
    const c=Math.cos(a),s=Math.sin(a)
    const points=sections.crown.xy.map(([x,y])=>[offset+c*x-s*y,s*x+c*y])
    return points.map((p,i)=>[p,points[(i+1)%points.length]])
      .filter(edge=>edge.some(([x])=>Math.abs(x-pitch/2)<4.5))
  }
  const cross=([x,y],[a,b],[u,v])=>(a-x)*(v-y)-(b-y)*(u-x)
  for(let i=0;i<=64;i++){
    const a=width*i/64
    const left=turns(a,0),right=turns(width/2-a,pitch)
    let gap=Infinity
    for(const [p,q] of left)for(const [r,s] of right){
      assert.ok(cross(p,q,r)*cross(p,q,s)>=0||cross(r,s,p)*cross(r,s,q)>=0,'tooth collision')
      gap=Math.min(gap,distance(p,r,s),distance(r,p,q))
    }
    assert.ok(gap>.1&&gap<.65,`tooth clearance ${gap}`)
  }
})

test('each striker touches its bell exactly at arrival and clears the swinging skirt',()=>{
  const {strike,profile}=model
  for(const [index,move] of [11,17].entries()){
    const step=sequence[move-1]
    for(let frame=-40;frame<=120;frame++){
      const f=sample(step,step.duration+frame/120)
      const {on,x,z,swing}=bellPose(f,index)
      assert.equal(on,frame>=0)
      const u=Math.cos(swing)*x-Math.sin(swing)*(strike.pivot-z)
      const h=strike.pivot-Math.sin(swing)*x-Math.cos(swing)*(strike.pivot-z)
      const axis=[Math.hypot(u,strike.y),h]
      const gap=Math.min(...profile.slice(1).map((p,i)=>distance(axis,profile[i],p)))-strike.radius
      if(!frame)near(gap,0)
      else assert.ok(gap>0,`hammer at frame ${frame} has ${gap} clearance`)
      if(frame===9)assert.ok(Math.abs(swing)>.2)
      if(frame>=104)near(swing,0)
    }
    assert.equal(bellPose(sample(step,0,0,true),index).swing,0)
    assert.equal(bellPose(sample(step,step.duration,0,true),index).swing,0)
  }
})
