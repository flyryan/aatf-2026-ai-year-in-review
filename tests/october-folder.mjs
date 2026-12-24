import test from 'node:test'
import assert from 'node:assert/strict'
import {change,cover,landing,lid,paper,papers,pose,upright} from '../src/october/folder.ts'
import {delay,departure,desk,folder,onStack,page,plus,table,unit} from '../src/october/leaf.ts'
import {portrait} from '../src/september/stage.ts'

const screens=[[320,780],[390,844],[750,845],[1024,768],[1280,720],[1920,1080],[2060,768]]
const see=f=>{const {cx,cy,focal}=table(f);return ([x,y,z])=>[cx+focal*x/z,cy+focal*y/z]}
const corners=({at,basis:[a,b]})=>[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,y])=>plus(at,[a,x*page.width*unit],[b,y*page.height*unit]))

test('the desk of the camera is the painted one',()=>{
  // Its back corner and the ends of its two far edges, measured in the painting.
  const f={w:1000,h:750,left:0,top:0,width:1000},{cx,cy,focal}=table(f)
  const [corner,right,left]=[[422.5,531],[1000,602.5],[250,565]].map(([x,y])=>{const z=focal/(y-cy);return [(x-cx)*z/focal,z]})
  const a=[right[0]-corner[0],right[1]-corner[1]],b=[left[0]-corner[0],left[1]-corner[1]]
  assert.ok(Math.abs(a[0]*b[0]+a[1]*b[1])/Math.hypot(...a)/Math.hypot(...b)<.06,'its edges meet at a right angle')
})
test('the folder lands flat with its hinge at the back, and the lid opens away from us',()=>{
  for(const [w,h] of screens){
    const big=Math.max(w/158,h/204)*1.18
    let last=cover(desk(w,h,change),big,change)
    for(let t=change;t<departure+delay;t+=1/120){
      const f=desk(w,h,t),next=cover(f,big,t),{at,basis:[u,v,n]}=pose(f,big,t)
      next.forEach((p,i)=>assert.ok(Math.hypot(p[0]-last[i][0],p[1]-last[i][1])<.17*Math.max(w,h)*(t<change+.2?2.2:1),w+' '+t))
      last=next
      if(t>landing+.2){
        assert.deepEqual(at,folder.hinge)
        assert.ok(n[1]<-.999&&v[2]<-.9&&u[0]>.9)
      }
    }
  }
  assert.equal(lid(landing),0)
  for(let t=landing;t<landing+.4;t+=.01)assert.ok(lid(t+.01)>=lid(t))
  assert.ok(Math.abs(lid(departure+delay)-upright)<.01&&upright>Math.PI/2)
})
test('the papers come out one after the other, stay the same size and end flat on the desk',()=>{
  papers.forEach((p,i)=>{
    if(i)assert.ok(p.from>papers[i-1].from+.15&&p.to>papers[i-1].to+.15)
    assert.ok(lid(p.from)>1.2&&p.to<departure+delay)
    const start=paper(i,p.from-.01),rest=paper(i,p.to)
    assert.ok(Math.hypot(...start.at.map((x,j)=>x-onStack(1)[j]))<.03)
    assert.ok(1-rest.at[1]<.012&&rest.bend===0&&rest.basis[2][1]<-.9999)
    let last=start
    for(let t=p.from;t<p.to+.05;t+=1/120){
      const next=paper(i,t),[a,b,n]=next.basis
      for(const v of [a,b,n])assert.ok(Math.abs(Math.hypot(...v)-1)<1e-9)
      assert.ok(Math.abs(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])<1e-9)
      assert.ok(Math.hypot(...next.at.map((x,j)=>x-last.at[j]))<.05,i+' '+t)
      assert.ok(next.at[1]<1)
      last=next
    }
    // All of it can be seen in every format, above the lower edge of the painting.
    for(const [w,h] of screens)for(const t of [p.to,departure+delay]){
      const f=desk(w,h,t)
      for(const [x,y] of corners(rest).map(see(f))){
        assert.ok(x>w*(portrait(w,h)?.02:.3)&&x<w*.98&&y<h*.985,[w,h,i,x/w,y/h].join(' '))
        assert.ok(f.top+y*f.width/w<742)
      }
    }
  })
})
