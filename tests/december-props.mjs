// Nothing in these three scenes moves without something that moves it.
import assert from 'node:assert/strict'
import test from 'node:test'
globalThis.Path2D??=class{moveTo(){}lineTo(){}ellipse(){}roundRect(){}rect(){}}
const {focus}=await import('../src/december/stage.ts')
const {pose,rest,face,press,reach}=await import('../src/december/robot.ts')
const {brew,belt}=await import('../src/december/brewer.ts')
const {flight,arrival,landing,over,lip,pipette,beyond,lean,drop}=await import('../src/december/inquiry.ts')
const frames=[[1920,1080],[1440,1080],[1080,1920],[2160,1000]]
// The lower end of the jaws, below the point the arm is steered by.
const jaws=grip=>{const spread=60+37*(1-grip);return -56+75*Math.cos(Math.asin((spread-50)/75))}
test('the first arm goes over the front of the drawer and pushes it shut',()=>{
  for(let t=1.36;t<2.7;t+=1/240){
    const {out,store}=pose(t),ahead=store.z-out-face
    // It leaves the drawer and comes down in front of it without cutting the wood.
    if(ahead>-24&&ahead<4)assert.ok(store.y+jaws(store.grip)<98,'through the front at '+t.toFixed(3))
    // The drawer moves only while both jaws press on it.
    if(out<reach-.5&&out>.05){
      assert.ok(Math.abs(ahead-7)<1e-6&&Math.abs(store.y-press)<2.5&&store.x===0,'nobody pushes at '+t.toFixed(3))
      assert.ok(store.y+jaws(store.grip)<202&&store.y+jaws(store.grip)-82>90)
    }
  }
  assert.ok(pose(2.74).store.y<rest-1000)
})
test('the belt carries both cups',()=>{
  assert.equal(belt.cups[1]-belt.cups[0],belt.swap)
  assert.equal(belt.swap%belt.slat,0)
  for(const x of belt.cups)assert.ok(x-60>belt.left&&x+60<belt.right)
  assert.ok(belt.cups[0]-belt.swap-60>belt.left-1)
  // A slat never goes half its own length in one picture, or it would seem to run backwards.
  for(let t=2.6;t<4;t+=1/60)assert.ok((brew(t+1/30).cups-brew(t).cups)*belt.swap<belt.slat/2)
})
test('the third card clears the front of the drawer before it drops in behind it',()=>{
  const z=.9,at=arrival(2),half=[131,118]
  const corners=q=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
    const [x,y]=[a*half[0]*q.grow,b*half[1]*q.grow]
    return [q.X+x*Math.cos(q.angle)-y*Math.sin(q.angle),q.Y+x*Math.sin(q.angle)+y*Math.cos(q.angle)]
  })
  let last
  for(let t=at;t<at+landing+.3;t+=1/240){
    const q=flight(2,t,z)
    if(last&&last.ahead!==q.ahead)for(const p of [last,q]){
      assert.ok(Math.max(...corners(p).map(p=>p[1]))<lip-20)
      const next=corners(flight(1,t,z))
      assert.ok(Math.min(...corners(p).map(p=>p[0]))>Math.max(...next.map(p=>p[0]))+2,'it jumps behind the card next to it')
    }
    if(last)assert.ok(Math.hypot(q.X-last.X,q.Y-last.Y)<9)
    last=q
  }
  assert.equal(flight(2,at+over-.01,z).ahead,true)
  assert.equal(last.ahead,false)
  assert.ok(Math.abs(last.X-246)<1e-9&&Math.abs(last.Y+146)<.5)
})
test('the pipette comes from beyond the edge, is in the dish for the drop, and leaves the same way',()=>{
  for(const [w,h] of frames){
    const {x,y,k}=focus(w,h),far=beyond({x,y,k,w})
    const tip=t=>[x+k*.9*(206+.94*(54+pipette(t,far)*Math.sin(lean))),y+k*.9*(196+.94*(-60-pipette(t,far)*Math.cos(lean)))]
    // Where it is drawn first and last, all of it is outside.
    for(const t of [6.04,8.8]){const [u,v]=tip(t);assert.ok(u>w+10||v<-10,w+'x'+h+' '+u+' '+v)}
    assert.equal(pipette(6.04,far),far);assert.equal(pipette(8.8,far),far)
    for(let t=6.95;t<=7.72;t+=.05)assert.equal(pipette(t,far),0)
    assert.ok(drop>6.95&&drop<7.72)
    let worst=0
    for(let t=6;t<9;t+=1/60)worst=Math.max(worst,Math.hypot(...tip(t+1/60).map((p,i)=>p-tip(t)[i]))/h)
    assert.ok(worst<.1,w+'x'+h+' '+worst)
  }
})
