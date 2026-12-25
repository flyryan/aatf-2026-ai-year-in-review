import test from 'node:test'
import assert from 'node:assert/strict'
import {lastDrive,playerAt,returns,robotAt} from '../src/april/ball.ts'
import {rallyView} from '../src/april/rally.ts'

const shapes=[[360,800],[390,844],[720,1280],[768,1024],[1000,1000]]
// How far the player's bat reaches to the left, and the robot's carriage to the right.
const bat=t=>{const p=playerAt(t);return Math.min(...[[-134,0],[0,-130],[-195,107],[-138,161]].map(([x,y])=>p.x+p.project(x,y,0)[0]*p.k/.9))}
const robot=t=>Math.max(robotAt(t).sx+44,robotAt(t).wx+13)

test('An upright picture shows both bats and the whole robot at every hit',()=>{
  const hits=returns.filter(q=>q.hit==='player'||q.hit==='ace')
  assert.equal(hits.length,4)
  for(const [w,h] of shapes)for(const q of hits)for(const dt of [-.1,0,.1]){
    const f=rallyView(w,h,q.t+dt),shape=w+'x'+h+' at '+(q.t+dt).toFixed(2)
    assert.ok(bat(q.t+dt)>f.left+4,shape+': the bat is cut off')
    assert.ok(robot(q.t+dt)<f.left+f.width-4,shape+': the robot is cut off')
  }
  // The robot stays whole when the camera moves in for the catch.
  for(const [w,h] of shapes)for(let t=lastDrive;t<5.1;t+=.05){
    const f=rallyView(w,h,t)
    assert.ok(robotAt(t).x-40>f.left&&robot(t)<f.left+f.width,w+'x'+h+' at '+t.toFixed(2))
  }
})

test('The upright camera leans with the rally and never whips, and the hall fills its picture',()=>{
  for(const [w,h] of shapes){
    let last=rallyView(w,h,0)
    for(let i=1;i<=305;i++){
      const f=rallyView(w,h,i/60)
      const drift=Math.abs(f.left+f.width/2-last.left-last.width/2)/f.width
      assert.ok(drift<.0035,`${w}x${h} at ${(i/60).toFixed(2)}: ${drift.toFixed(4)}`)
      assert.ok(f.left>=0&&f.left+f.width<=1000)
      assert.ok(f.top+f.width*h/w<1044.4)
      last=f
    }
  }
})
