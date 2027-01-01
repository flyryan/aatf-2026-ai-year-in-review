import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rig,crane,sight,props,landing} from '../src/december/witness.ts'
import {focus} from '../src/december/stage.ts'

const sizes=[[1920,1080],[2560,1080],[1280,960],[1080,1920],[390,844]]
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' ≠ '+b)
const shot=(w,h,t)=>{
  const s={...focus(w,h),w,h,t},r=rig(s),eye=crane(s,r)
  return {s,r,eye,see:sight(eye)}
}
test('the crane lands square over the table, on the binder’s own frame',()=>{
  for(const [w,h] of sizes){
    const {see}=shot(w,h,landing)
    for(const [x,y] of [[0,0],[w,h],[w*.7,h*.4]]){
      const p=see(x,y,0)
      near(p[0],x);near(p[1],y);near(p[2],1)
    }
  }
})
test('the low view shares the horizon and the table edge of the painted room',()=>{
  for(const [w,h] of sizes){
    const {r,eye,see}=shot(w,h,.6)
    assert.equal(eye.pitch,0)
    near(see(0,-1e9,0)[1],eye.cy,.01)
    // The painted table starts at .733 of the picture, its horizon is .496.
    const high=r.room*(r.low.y-r.far)/r.f,row=v=>see(0,r.far,r.low.z+(.496-v)*high)[1]
    near(row(.496),eye.cy)
    assert.ok(see(0,r.far,0)[1]<=row(.733)&&see(0,r.far,0)[1]>row(.72))
    assert.ok(row(0)<=0,'the ceiling reaches the top of the frame')
  }
})
test('straight edges stay straight and nothing jumps during the climb',()=>{
  for(const [w,h] of sizes){
    let last
    for(let f=0;f<=landing*60;f++){
      const {s,see}=shot(w,h,f/60)
      const [a,m,b]=[[w*.4,h*.3],[w*.55,h*.42],[w*.7,h*.54]].map(([x,y])=>see(x,y,0))
      const d=(b[0]-a[0])*(m[1]-a[1])-(b[1]-a[1])*(m[0]-a[0])
      assert.ok(Math.abs(d)<1e-3*Math.hypot(b[0]-a[0],b[1]-a[1]))
      const now=see(s.x,s.y-270*s.k,0)
      if(last)assert.ok(Math.hypot(now[0]-last[0],now[1]-last[1])<h*.03)
      last=now
    }
  }
})
test('the nameplate stands upright until it leaves the frame',()=>{
  for(const [w,h] of sizes)for(let f=60;f<130;f++){
    const {s,r,see}=shot(w,h,f/60),{plate:[x,y]}=props(s,r)
    const [foot,top]=[0,106].map(z=>see(x,y,z*s.k))
    if(top[1]<0)break
    assert.ok(Math.abs(top[0]-foot[0])<.12*Math.abs(top[1]-foot[1])+.5,w+' '+f)
  }
})
test('the microphone and nameplate leave before the first page turns',()=>{
  for(const [w,h] of sizes){
    const {s,r,see}=shot(w,h,landing),{mic,plate}=props(s,r)
    for(const z of [0,110,400])assert.ok(see(mic[0],mic[1]+80*s.k,z*s.k)[1]<0)
    for(const z of [0,106])assert.ok(see(plate[0],plate[1]+40*s.k,z*s.k)[1]<0)
    // Early on they stand whole inside the frame, clear of each other.
    const low=shot(w,h,.6)
    const foot=low.see(mic[0]+104*s.k,mic[1],0),end=low.see(plate[0]-191*s.k,plate[1],0),far=low.see(plate[0]+191*s.k,plate[1],0)
    assert.ok(foot[0]<end[0]&&far[0]<w&&end[1]<h)
    assert.ok(low.see(mic[0],mic[1],400*s.k)[1]>0)
  }
})
test('the window light on the varnish stays until all of it has left the picture',()=>{
  const code=readFileSync(new URL('../src/december/witness.ts',import.meta.url),'utf8')
  const reach=code.match(/fillRect\(0,rim\[1\],w,(\d+)\*k\)/)?.[1]
  assert.ok(Number(reach)>0)
  assert.ok(code.includes('if(rim[1]>-'+reach+'*k){'),'the light is '+reach+'k high')
})
