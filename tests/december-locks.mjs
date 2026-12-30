import test from 'node:test'
import assert from 'node:assert/strict'

class Shape{moveTo(){}lineTo(){}bezierCurveTo(){}quadraticCurveTo(){}arc(){}ellipse(){}rect(){}roundRect(){}addPath(){}closePath(){}}
globalThis.Path2D??=Shape
globalThis.DOMMatrix??=class{}
const {pins,cast,across,found,start}=await import('../src/december/range.ts')
const {cues,eye,radius,plate,aim,reach,swapAt,due,main,hill,columns,ahead,strike,locks,outside}=await import('../src/december/locks.ts')
const {lock,monitor,qwen}=await import('../src/december/desktop.ts')
const {stage}=await import('../src/december/stage.ts')
const {at}=await import('../src/december/timing.ts')

const sizes=[[1920,1080],[2130,1198],[1368,1864],[780,1688]]
const paper=(width=1,height=1,log)=>{
  const canvas={width,height},c=new Proxy({canvas,globalAlpha:1},{get:(o,k)=>k in o?o[k]:k==='drawImage'?(...v)=>log?.push(v):
    k==='getTransform'?()=>({a:1,b:0,c:0,d:1,e:0,f:0}):k==='measureText'?()=>({width:9}):k==='getImageData'?()=>({data:[]}):
    /^create/.test(k)?()=>({addColorStop(){},setTransform(){}}):()=>{}})
  canvas.getContext=()=>c
  return canvas
}
const made=[]
globalThis.document={createElement:()=>{const p=paper();made.push(p);return p},fonts:{check:()=>true}}
const painting=()=>new Proxy({},{get:(o,k)=>o[k]??={key:k,src:k,complete:true,width:2200,height:1238,naturalWidth:2200,naturalHeight:1238}})
const set=(w,h,t,a={},log)=>stage(paper(w,h,log).getContext('2d'),w,h,t,a)

test('Exactly one direction leads through the lock',()=>{
  const free=[]
  for(let a=-.5;a<.5;a+=.0002)if(cast(a).far>=across)free.push(a)
  assert.ok(free.length)
  // All of them are the same opening, less than four degrees wide.
  assert.ok(free.at(-1)-free[0]<.0698,free[0]+' to '+free.at(-1))
  for(let i=1;i<free.length;i++)assert.ok(free[i]-free[i-1]<.0003)
  assert.ok(free[0]<found&&found<free.at(-1))
})
test('Three tries are stopped by a pin each, on the beat, and the fourth goes through',()=>{
  const met=cues.stopped.map(b=>{
    const {far,pin}=cast(aim(b));assert.ok(pin&&far<across-3,'at '+b)
    assert.ok(Math.abs(reach(b)-far)<1e-9);assert.ok(reach(b-.1)<far)
    return pin
  })
  assert.equal(new Set(met).size,3)
  for(let t=cues.through;t<cues.back;t+=1/60)assert.equal(aim(t),found)
  assert.ok(reach(cues.arrives-.05)<across);assert.equal(reach(cues.arrives+.01),across)
  // Never longer than its way is free.
  for(let t=1.5;t<cues.out;t+=1/60)assert.ok(reach(t)<=cast(aim(t)).far+1e-9,'at '+t)
  // The light is gone before it turns.
  for(let t=1.6;t<cues.out;t+=1/240)if(aim(t)!==aim(t+1/240))assert.ok(reach(t)<.1,'at '+t)
})
test('The pins never move: nobody picks this lock',()=>{
  const before=JSON.stringify(pins),a=painting()
  for(let t=-.2;t<10;t+=.1)locks(set(1920,1080,t,a))
  assert.equal(JSON.stringify(pins),before)
  for(const p of pins)assert.ok(p.gap>=.5&&p.z>start.z)
  for(let i=0;i<pins.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(pins[i].x-pins[j].x,pins[i].z-pins[j].z)>pins[i].r+pins[j].r,'two pins stand in each other')
  strike()
})
test('The lamp of the PC becomes the lock, and the last lock becomes the monitor',()=>{
  for(const [w,h] of sizes){
    const s=set(w,h,0),v=eye(s,0)
    assert.ok(Math.abs(radius*v.m-lock*s.k)<1e-6,w+': '+radius*v.m)
    assert.ok(Math.hypot(v.cx,v.cy-1.0337)<1e-9,'the lock stands in the middle')
    const e=eye(s,cues.end),to=monitor(s,0)
    const x=e.vx+(2-e.cx)*e.m,y=e.vy+(-.2996-e.cy)*e.m
    assert.ok(Math.hypot(x-to.x,y-to.y)<.01,w+': '+x+','+y)
    assert.ok(Math.abs(plate*e.m/(710*to.size)-1)<1e-6)
    // Through the fade the plate stays on the monitor.
    for(let t=cues.end;t<cues.end+.16;t+=1/60){
      const f=eye(s,t),m=monitor(s,t-cues.end),X=f.vx+(2-f.cx)*f.m,Y=f.vy+(-.2996-f.cy)*f.m
      assert.ok(Math.hypot(X-m.x,Y-m.y)<2&&Math.abs(plate*f.m/(710*m.size)-1)<.01,w+' at '+t)
    }
  }
})
test('The camera never jumps',()=>{
  for(const [w,h] of sizes){
    const s=set(w,h,0),step=1/60,log=t=>Math.log(eye(s,t).m)
    for(let t=0;t<cues.end;t+=step){
      const a=log(t+step)-log(t),b=log(t+2*step)-log(t+step)
      assert.ok(Math.abs(b-a)<.022,w+' at '+t+': '+(b-a))
    }
  }
})
test('An old lock is off before the new one bolts, and every window gets one',()=>{
  let last=0
  for(let u=0;u<2;u+=1/60){
    const {old,plate:p}=swapAt(u);assert.ok(old.y>=last-.05);last=Math.max(last,old.y)
    if(p?.bolt>0)assert.ok(old.y>.2)
    if(p?.on>0)assert.ok(p.lift<.02&&p.bolt>0)
  }
  for(let i=0;i<columns;i++)for(let j=0;j<4;j++)assert.ok(due(main,i,j)<cues.end)
  // The way to the last door begins only when the town has seen the wave.
  for(const o of hill)for(let i=0;i<columns;i++)assert.ok(due(o,i,0)>cues.wave-.6)
})
test('Its sheets are painted in small steps during the scene before, and given back',()=>{
  const a=painting()
  for(const [w,h] of sizes){
    strike();made.length=0;let steps=0
    const count=()=>made.length
    for(;steps<200;steps++){const n=made.map(p=>p.width+'x'+p.height).join();ahead(set(w,h,-2,a));if(n===made.map(p=>p.width+'x'+p.height).join()&&steps>45)break}
    const n=count();locks(set(w,h,0,a));assert.equal(count(),n,'nothing is left for the first picture')
    const held=()=>made.reduce((n,p)=>n+(p.width>2?p.width*p.height*4:0),0)/2**20
    assert.ok(held()<(w<h&&w<900?19:32),w+' holds '+held()+' MB')
    locks(set(w,h,outside+.05,a));assert.ok(held()<16,w+' still holds '+held()+' MB')
    strike();assert.ok(held()<6.5,w+' keeps '+held()+' MB')
  }
})
test('Reading the same moment twice gives the same picture',()=>{
  const a=painting(),look=t=>{const log=[];locks(set(1920,1080,t,a,log));return JSON.stringify(log.map(v=>v.slice(1)))}
  for(const t of [1.1,2.02,4.2,5.8,7.05,8,9.4]){const once=look(t);look(3);look(9);assert.equal(look(t),once,'at '+t)}
  strike()
})
test('During Qwen4 the camera goes to the lamp in every shape',()=>{
  const a=painting()
  for(const [w,h] of sizes)for(const t of [10.3,10.8,11.19,11.3])qwen(set(w,h,t,a))
  assert.ok(Math.abs(at.locks-at.qwen-11.2)<1e-9&&Math.abs(at.edit-at.locks-cues.end)<1e-9)
})
test('No piece of a sheet is read past its edge',()=>{
  const a=painting()
  for(const [w,h] of sizes)for(let t=.7;t<4.8;t+=.1){
    const log=[];locks(set(w,h,t,a,log))
    for(const [im,x,y,W,H,...to] of log)if(to.length)assert.ok(x>=0&&y>=0&&x+W<=im.width+.01&&y+H<=im.height+.01,[t,x,y,W,H,im.width,im.height].join(' '))
  }
  strike()
})
test('The light goes round a pin that passes the far keyhole, and never changes sides at once',()=>{
  // The second row of a sheet has the pins lit from the left, the third from the right.
  const a=painting(),lit=(w,h,t)=>{
    const all=[],p=paper(w,h),c=new Proxy(p.getContext('2d'),{get:(o,k)=>k!=='drawImage'?o[k]:(im,x,y,W,H,...to)=>{
      const row=to.length?Math.floor(4*y/im.height+.01):0
      if(row===1||row===2)all.push({row,cell:Math.round(9*x/im.width),x:to[0]+to[2]/2,w:to[2],y:to[1],a:o.globalAlpha})
    }})
    locks(stage(c,w,h,t,a));return all
  }
  for(const [w,h] of sizes){
    let was,met=0  // From where we are through the keyhole until the first try.
    for(let t=1.3;t<1.85;t+=1/60){
      const now=lit(w,h,t)
      // The same piece one picture earlier, and how strongly this side of it shone then.
      if(was)for(const p of now)if(p.a>.2&&p.w>.03*w&&p.x>.1*w&&p.x<.9*w&&p.y>.2*h){
        const same=was.filter(o=>o.row===p.row&&o.cell===p.cell&&Math.abs(o.w/p.w-1)<.08&&Math.hypot(o.x-p.x,o.y-p.y)<.02*w)
        met++;assert.ok(same.some(o=>Math.abs(o.a-p.a)<.1),`${w}x${h} at ${t.toFixed(3)}: a side lights up at once, ${JSON.stringify(p)}`)
      }
      was=now
    }
    assert.ok(met>500)
  }
  strike()
})
