import test from 'node:test'
import assert from 'node:assert/strict'
import {contact,impact,release,retrieve} from '../src/september/reach.ts'
import {groceries,room,unit,watch} from '../src/september/watch.ts'

test('Skunky tracks the carton with his eyes before turning his head',()=>{
  const table=watch(contact)
  assert.ok(watch(168.65).gaze>table.gaze+.5)
  assert.equal(watch(contact-.34).gaze,table.gaze)
  assert.ok(watch(171.38).gaze>table.gaze+.5)
  assert.ok(watch(release).pitch>.15)
  const falling=watch(impact-.12)
  assert.ok(falling.gaze<.2 && falling.pitch>0)
  const bin=watch(impact+.16)
  assert.ok(bin.pitch<-.1 && bin.gaze<.04)
  assert.equal(bin.gaze,watch(impact+.4).gaze)
  assert.ok(watch(174).pitch>.2)
  for(let i=0;i<420;i++){
    const t=168+i/60,p=watch(t),q=watch(t+1/60)
    if(t>=contact && t<impact+.5)assert.equal(p.blink,0)
    assert.ok(Math.abs(p.pitch-q.pitch)<.031)
    assert.ok(Math.abs(p.gaze-q.gaze)<.07)
  }
})

test('the robot’s elbow and Skunky’s feet and tail stay in frame throughout the lift',()=>{
  // The tail pivot is behind the right hip. Its tip never swings beyond
  // the full width of the tail at rest, 951px in the square source cel.
  const tip=groceries.x+951*groceries.scale
  const toes=groceries.y+954*groceries.scale
  for(const ratio of [.42,9/16,.71,.82,.9,1.1,1.12,1.33,1.5,16/9,2.67,3.2]){
    for(let i=0;i<=210;i++){
      const t=168+i/30
      const f=room(ratio,1,t)
      const x=u=>(u*unit-f.left)/f.width
      const y=v=>(v*unit-f.top)*ratio/f.width
      assert.ok(x(retrieve(t).elbow[0]-9.3)>.018)
      assert.ok(x(tip)<.99)
      assert.ok(y(toes)<.90)
      assert.ok(y(300)<.96)
      if(ratio>=.86 && ratio<1.12)assert.ok(y(35)>.34,'tablet caption covers the robot')
    }
  }
})
