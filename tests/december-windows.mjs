import assert from 'node:assert/strict'
import test from 'node:test'
import {offices,storeys,towers,groups,flights,flightAt,cityView,clear} from '../src/december/windows.ts'
test('the office lights advance through every team once',()=>{
  assert.equal(towers.length*offices*storeys,43000)
  const count=t=>towers.reduce((n,r)=>n+10*groups(t,r),0)
  let prior=count(0)
  assert.equal(prior,0)
  for(let t=.1;t<5.6;t+=.1){
    assert.ok(count(t)>=prior)
    prior=count(t)
  }
  assert.equal(prior,43000)
  assert.equal(towers.filter(t=>t.main).length,1)
})
const screens=[[1920,1080],[1080,1920],[390,844],[1366,768],[1000,1000]]
test('every light leaves one roof and lands on another that is still in view',()=>{
  for(const [w,h] of screens){
    const list=flights(w,h)
    assert.ok(list.length>=20,w+'x'+h+' has '+list.length)
    for(const f of list){
      assert.notEqual(f.from,f.to)
      assert.ok(towers.includes(f.from)&&towers.includes(f.to))
      assert.ok(groups(f.start,f.from)>=40&&groups(f.end,f.to)>=90,'both offices are occupied')
      for(const t of [f.start,(f.start+f.end)/2,f.end])assert.ok(clear(w,h,f.from,t)&&clear(w,h,f.to,t))
      // The ends stay fixed to their own roofs as the camera backs away.
      for(const [t,r] of [[f.start-.2,f.from],[f.start,f.from],[f.end,f.to],[f.end+.4,f.to]]){
        const v=cityView(w,h,t),a=flightAt(v,f,t),b=v.roof(r)
        assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-9)
      }
    }
  }
})
test('a light keeps its path from frame to frame, inside the picture, all the way across',()=>{
  for(const [w,h] of screens)for(const f of flights(w,h)){
    let prior
    for(let t=f.start;t<=f.end;t+=1/60){
      // The route is the same whichever frame asks for it.
      assert.ok(flights(w,h).includes(f))
      const [x,y]=flightAt(cityView(w,h,t),f,t)
      assert.ok(x>w*.04&&x<w*.97&&y>0&&y<h*.83)
      if(prior)assert.ok(Math.hypot(x-prior[0],y-prior[1])<.03*Math.max(w,h),'jump at '+t)
      prior=[x,y]
    }
  }
})
