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

// Grass, stones and the edge of the neck are worked out once and kept. The first picture that
// needs them may be any: after a jump, or with the camera nearer or further away.
test('The course looks the same whichever of its pictures was drawn first',async t=>{
  const before={Path2D:globalThis.Path2D,document:globalThis.document}
  t.after(()=>{for(const [k,v] of Object.entries(before))if(v===undefined)delete globalThis[k];else globalThis[k]=v})
  let calls
  const pen=(canvas={width:1280,height:720})=>new Proxy({canvas},{
    get:(o,k)=>k in o?o[k]:typeof k==='symbol'?undefined:k==='globalAlpha'?1:k==='getTransform'?()=>({}):(...a)=>{calls?.push(k+' '+a.map(x=>typeof x==='object'?'':x).join(' '));return {addColorStop(){}}},
    set:(o,k,v)=>{if(k!=='globalAlpha')calls?.push(k+' '+(typeof v==='object'?'':v));return true}})
  globalThis.Path2D=class{constructor(){return pen()}}
  globalThis.document={createElement(){const e={width:0,height:0,getContext:()=>e.pen??=pen(e)};return e}}
  const art={headland:{},links:{},'mill-house':{}},drawn=(course,at)=>{calls=undefined;course(pen(),316,art,-600,-300,1200,600);calls=[];course(pen(),at,art,-600,-300,1200,600);return calls}
  const load=n=>import('../src/november/finale/course.ts?'+n).then(m=>m.course)
  const [one,other]=[await load(1),await load(2)]
  for(const at of [323.2,321,318.9])other(pen(),at,art,-600,-300,1200,600)
  for(const at of [314.2,319.5,322.4]){
    const a=drawn(one,at),b=drawn(other,at)
    assert.ok(a.length>9000);assert.deepEqual(a,b)
  }
})
