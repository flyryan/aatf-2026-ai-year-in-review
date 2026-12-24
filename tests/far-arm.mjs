import test from 'node:test'
import assert from 'node:assert/strict'
import {counting,finger,pointing,resting} from '../src/overture/far-arm.ts'
import {startTimes,terminalAt} from '../src/overture/terminals.ts'
import {routes} from '../src/january/planes.ts'
import {origin} from '../src/january/glider.ts'

// Terminals on the desk of a wide picture.
const tile=i=>terminalAt(i,95,[326,245])
const tip=({wrist:[x,y],turn})=>[x-finger*Math.cos(turn),y-finger*Math.sin(turn)]
const far=([a,b],[c,d])=>Math.hypot(a-c,b-d)

test('Skunky’s finger touches the fifth terminal as it lights, and aims at the others',()=>{
  const rest=resting(0,0)
  const last=counting(rest,startTimes[4],tile)
  assert.equal(last.arm.paw,2)
  assert.ok(far(tip(last.arm),tile(4))<1.5)
  for(let i=1;i<4;i++){
    const {arm}=counting(rest,startTimes[i]+.1,tile),[x,y]=tip(arm),[u,v]=tile(i)
    const [a,b]=arm.wrist,off=Math.abs((u-a)*(y-b)-(v-b)*(x-a))/far([u,v],arm.wrist)/finger
    assert.ok(arm.paw===2&&off<.06,i+' '+off)
    assert.ok(x>u+30,'the finger stays clear of the row')
  }
  assert.deepEqual(counting(rest,7.4,tile).arm,rest)
  assert.deepEqual(counting(rest,11.7,tile).arm,rest)
})

test('His far arm moves without a jump and keeps its length',()=>{
  const rest=resting(0,0)
  let before=counting(rest,7.3,tile).arm
  for(let t=7.3;t<11.8;t+=1/60){
    const {arm}=counting(rest,t,tile)
    for(const joint of ['wrist','elbow'])assert.ok(far(arm[joint],before[joint])<24,joint+' '+t)
    assert.ok(Math.abs(arm.turn-before.turn)<.2,'turn '+t)
    assert.ok(Math.abs(arm.paw-before.paw)<=1,'paw '+t)
    if(arm.paw===2)for(const [a,b] of [[arm.wrist,arm.elbow],[arm.elbow,arm.shoulder]]){
      const l=far(a,b);assert.ok(l>88&&l<124,l+' at '+t)
    }
    before=arm
  }
})

test('He points at the red plane while it climbs',()=>{
  const red=routes(1000,562.5,false).flock[0]
  for(const t of [1.6,2,2.3]){
    const plane=origin(red.pose(t)),to=[(plane.x-284)/.648,(plane.y-181)/.648]
    const arm=pointing(resting(0,0),to,188,1,false),[x,y]=tip(arm)
    const line=Math.atan2(arm.wrist[1]-to[1],arm.wrist[0]-to[0])
    assert.ok(Math.abs(line-arm.turn)<.001&&x<arm.wrist[0]&&y<arm.wrist[1])
  }
})
