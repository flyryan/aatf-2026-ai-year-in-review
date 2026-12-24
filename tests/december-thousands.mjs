import assert from 'node:assert/strict'
import test from 'node:test'
import {cues,working,skyline,lens,flights,flightAt,seen,hand,litAt,closeUp,lightIn,travelled,speed} from '../src/december/thousands.ts'
import {offices,storeys} from '../src/december/windows.ts'
const screens=[[1920,1080],[1080,1920],[390,844],[1440,1080],[1000,1000]]
test('in January at most two of the five run, and only after the hand was there',()=>{
  for(let t=.45;t<cues.back;t+=1/60){
    const on=[0,1,2,3,4].filter(i=>working(i,t).on>.5)
    assert.ok(on.length<=2,'at '+t.toFixed(2)+' '+on)
    for(const i of on)assert.ok(cues.touches.some(([at,k])=>k===i&&at<=t+.04&&t-at<1.05))
  }
  for(const [at,i] of cues.touches)assert.equal(hand(at).on,i)
})
test('nobody else waits for the hand',()=>{
  assert.equal(skyline.length*offices*storeys,43000)
  assert.equal(skyline.filter(r=>r.main).length,1)
  for(let j=0;j<storeys;j++)for(let i=0;i<offices;i++)assert.ok(litAt(i,j)<4)
})
test('tens of thousands of windows stand in the picture',()=>{
  for(const [w,h] of screens){
   let prior=0
   for(const t of [5.4,6.2,7,7.8,8.6,9.4]){
    const v=lens(w,h,t)
    let n=0
    for(const r of skyline)for(let j=0;j<storeys;j++)for(let i=0;i<offices;i++){
      const p=[r.x-95+10*i,r.y+5+10*j,r.z],[x,y,s]=v.at(p)
      if(p[2]+v.d<14||x<0||x>w||y<0||y>h)continue
      if(!skyline.some(o=>{
        if(o===r||o.z>=r.z||o.z+v.d<14)return false
        const [ox,oy,os]=v.at([o.x,o.y,o.z])
        return Math.abs(x-ox)<100*os&&y>oy
      }))n++
    }
    // A square shows the whole city early and then only keeps it.
    assert.ok(n>prior*(w===h?.98:1),'the city goes on growing');prior=n
   }
   assert.ok(prior>20000)
  }
})
test('under three in a hundred lights are white, and those leave the hand',()=>{
  for(const [w,h] of screens){
    const list=flights(w,h).filter(f=>!f.near),shown=list.filter(f=>f.start>=6.8&&f.start<9.6),white=shown.filter(f=>f.kind==='white')
    assert.deepEqual(white.map(f=>f.start),cues.white)
    assert.ok(white.length/shown.length<.03)
    for(const f of white)for(const t of [f.end,9.6]){
      const v=lens(w,h,t),[x,y]=v.at(f.to);assert.ok(x>0&&x<w&&y>0&&y<h)
      for(const g of white)if(g!==f){const [a,b]=v.at(g.to);assert.ok(Math.hypot(a-x,b-y)>60*v.k,'three separate windows')}
    }
    for(const f of list){
      assert.ok(seen(lens(w,h,f.end),f.to,skyline.find(r=>Math.abs(f.to[0]-r.x)<=100&&f.to[2]>=r.z&&f.to[2]<r.z+170)),'lands in sight')
    }
  }
})
test('a light keeps its path and never jumps',()=>{
  for(const [w,h] of screens)for(const f of flights(w,h)){
    let prior
    for(let t=f.start;t<=Math.min(f.end,9.6);t+=1/60){
      const [x,y]=lens(w,h,t).at(flightAt(f,t))
      if(prior)assert.ok(Math.hypot(x-prior[0],y-prior[1])<.045*Math.max(w,h),w+'x'+h+' '+f.kind+' jump at '+t.toFixed(2)+' '+Math.hypot(x-prior[0],y-prior[1])/Math.max(w,h))
      prior=[x,y]
    }
  }
})
test('one camera move: from the five to the city it only ever goes back, then rests',()=>{
  for(const [w,h] of screens){
    let d=0
    for(let t=cues.back;t<9.4;t+=1/60){const v=lens(w,h,t);assert.ok(v.d>=d-1e-6,'forward at '+t);d=v.d}
    // Slow enough from the third caption on that the eye can follow a light.
    for(let t=6.8;t<9.4;t+=.1){
      const a=lens(w,h,t),b=lens(w,h,t+.1)
      for(const p of [[0,0,0],[300,100,-280],[-600,0,560]]){const [x,y]=a.at(p),[q,z]=b.at(p);assert.ok(Math.hypot(x-q,y-z)<.011*Math.max(w,h),'calm at '+t.toFixed(1))}
    }
    for(const t of [cues.back,cues.dive]){const a=lens(w,h,t-1e-4),b=lens(w,h,t+1e-4);assert.ok(Math.abs(a.d-b.d)<.5)}
  }
  for(let t=9.5;t<11.4;t+=.01)assert.ok(speed(t+.01)>=speed(t)&&travelled(t+.01)>=travelled(t))
})
