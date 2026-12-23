import test from 'node:test'
import assert from 'node:assert/strict'
import {viewOfCourse,horizonOf,sea,millZ,shoreX,shoreY,foot,neck,roll} from '../src/november/finale/course.ts'
import {theatre,uncut} from '../src/november/finale/den.ts'

const times=Array.from({length:613},(_,i)=>313.5+i/60)
test('the foot of the mill’s cliff is on the water in every frame',()=>{
  const lowest=Math.max(...foot.map(p=>p[1]))
  assert.ok(Math.abs(shoreY(lowest)-sea)<.01)
  for(const t of times){
    const v=viewOfCourse(t)
    for(const [x,y] of foot){
      // Follow the sight line through the painted waterline down to the
      // sea. It lands beside the rock, never out in front of it.
      const drop=(v.height-sea)/(v.height-shoreY(y))
      const z=v.z+(millZ-v.z)*drop
      assert.ok(z>millZ-.02&&z<millZ+6.5,'waterline at '+z+' at '+t)
      const a=v.pt(shoreX(x),shoreY(y),millZ),b=v.pt(v.x+(shoreX(x)-v.x)*drop,sea,z)
      assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6)
    }
  }
})
test('the painted horizon and the water share one camera through the whole shot',()=>{
  for(const t of times){
    const v=viewOfCourse(t)
    if(v.pitch>1.2)break
    assert.ok(Math.abs(v.pt(0,sea,v.z+1e7)[1]-horizonOf(v))<.01)
  }
})
test('land carries the rails from the tee to the mill, wider than the boards',()=>{
  for(let z=-2;z<=11;z+=.02)for(const side of [-1,1])assert.ok(neck(z,side)*side>1.647+.2)
  assert.ok(roll(323.4).cupZ<millZ)
})

// A rounded clip that cuts nothing still makes every picture under it dear in Safari.
test('The course is cut to the television only while a corner of the screen is in view',()=>{
  for(const [w,h] of [[320,568],[390,844],[768,1024],[1120,1000],[1366,768],[1920,1080],[2560,1000]]){
    const flags=[]
    for(let t=313.2;t<324;t+=1/30){
      const p=theatre(w,h,t),width=644*p.zoom,height=width*9/16,r=8*p.zoom
      const whole=uncut(w,h,p.x0,p.y0,p.x0+width,p.y0+height,r)
      const inside=[[0,0],[w,0],[0,h],[w,h]].every(([x,y])=>
        Math.hypot(Math.max(p.x0+r-x,0,x-p.x0-width+r),Math.max(p.y0+r-y,0,y-p.y0-height+r))<=r)
      if(whole)assert.ok(inside,w+'x'+h+' at '+t)
      flags.push(whole)
    }
    assert.equal(flags[0],false)
    assert.ok(flags.at(-1),w+'x'+h+' is still cut when the camera is through the screen')
  }
})
