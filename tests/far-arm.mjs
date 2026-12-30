import test from 'node:test'
import assert from 'node:assert/strict'
import {counting,gesture,pointing,resting,tip} from '../src/overture/far-arm.ts'
import {startTimes,terminalAt} from '../src/overture/terminals.ts'
import {routes} from '../src/january/planes.ts'
import {origin} from '../src/january/glider.ts'

// Terminals on the desk of a wide picture.
const tile=i=>terminalAt(i,95,[326,245])
const far=([a,b],[c,d])=>Math.hypot(a-c,b-d)
const digits=['index','middle','ring','thumb']
const angle=n=>Math.abs(Math.atan2(Math.sin(n),Math.cos(n)))
// How far beside the target the stretched finger points.
const beside=(arm,[u,v])=>{
  const [x,y]=tip(arm)
  return angle(arm.turn-arm.hand.index[7]*Math.PI/180-Math.atan2(y-v,x-u))
}
// How far the wrist is bent.
const wrist=({elbow,wrist:[x,y],turn})=>angle(Math.atan2(elbow[1]-y,elbow[0]-x)-turn)

test('Skunky’s finger touches the fifth terminal as it lights',()=>{
  const rest=resting(0,0)
  const last=counting(rest,startTimes[4],tile),[x,y]=tip(last.arm),[u,v]=tile(4)
  assert.ok(Math.abs(x-u)<1.5&&Math.abs(y-v)<9,[x,y,u,v]+'')
  assert.deepEqual(counting(rest,8,tile),{arm:rest,light:0})
  assert.deepEqual(counting(rest,12,tile),{arm:rest,light:0})
})

test('His paw is on its way up until the tap, never waits in the air, and goes straight home',()=>{
  const rest=resting(0,0),last=startTimes[4],at=t=>tip(counting(rest,t,tile).arm),end=at(last)
  const left=t=>far(at(t),end),frame=1/60
  // Every frame of the way brings the fingertip nearer, at a pace one can see.
  for(let t=8.5;t<last-.05;t+=frame)assert.ok(left(t)-left(t+frame)>.6,'it waits at '+t)
  // When the fourth lights it is still well away from the row.
  assert.ok(left(startTimes[3])>45,'too early '+left(startTimes[3]))
  // One tap: a tenth of a second at the glass, and off again, further with every frame.
  for(let t=last;t<last+.07;t+=frame)assert.ok(left(t)<1,'it leaves at '+t)
  for(let t=last+.12;t<11.6;t+=frame)assert.ok(left(t+frame)-left(t)>.2,'it waits on the way home at '+t)
  assert.ok(left(last+.5)>50)
})

test('His paw gets brighter on its way to the lights, and most when a terminal lights',()=>{
  const rest=resting(0,0),light=t=>counting(rest,t,tile).light
  for(let t=8.2;t<startTimes[4]+.08;t+=1/60)assert.ok(light(t+1/60)>=light(t),'darker at '+t)
  const last=startTimes[4]
  assert.ok(light(last+.09)-light(last-.1)>1.5*(light(last-.1)-light(last-.29)),'the tap does not show')
})

test('His wrist is straight at the tap, and never bent hard on the way',()=>{
  const rest=resting(0,0)
  for(let t=8.1;t<11.9;t+=1/60)assert.ok(wrist(counting(rest,t,tile).arm)<.7,'at '+t)
  for(let t=10;t<10.45;t+=1/60)assert.ok(wrist(counting(rest,t,tile).arm)<.15,'at '+t)
})

test('His far arm leaves the desk and comes home without a jump, in a new shape every frame',()=>{
  const rest=resting(0,0)
  let before=counting(rest,8,tile),quick=0
  for(let t=8;t<12;t+=1/60){
    const now=counting(rest,t,tile),{arm}=now,past=before.arm
    for(const joint of ['wrist','elbow'])assert.ok(far(arm[joint],past[joint])<13,joint+' '+far(arm[joint],past[joint])+' at '+t)
    for(const name of digits){
      const way=far(tip(arm,name),tip(past,name))
      quick=Math.max(quick,way)
      assert.ok(way<21,name+' '+way+' at '+t)
    }
    assert.ok(Math.abs(arm.turn-past.turn)<.12,'turn '+t)
    assert.ok(Math.abs(now.light-before.light)<.14,'light '+t)
    for(const [a,b] of [[arm.wrist,arm.elbow],[arm.elbow,arm.shoulder]]){
      const l=far(a,b);assert.ok(l>42&&l<130,l+' at '+t)
    }
    if(t>8.4&&t<10.1||t>10.4&&t<11.6)assert.ok(far(tip(arm),tip(past))>.2,'still at '+t)
    before=now
  }
  assert.ok(quick>4&&quick<8,'pace '+quick)
})

test('The paw rises before its finger is stretched, and lands with the fingertips last',()=>{
  const rest=resting(0,0),to=pointing(rest.shoulder,tile(4),1,1)
  const up=gesture(rest,to,late=>.5-late,false),down=gesture(rest,to,late=>.12+late,true)
  assert.ok(up.wrist[1]<rest.wrist[1]-40)
  // The wrist is nearly on the desk again, and the fingertips still hang above it.
  const lift=name=>tip(rest,name)[1]-tip(down,name)[1]
  assert.ok(lift('index')>4&&lift('index')>rest.wrist[1]-down.wrist[1]-20)
})

test('He points at the red plane while it climbs',()=>{
  const red=routes(1000,562.5,false).flock[0]
  for(const t of [1.6,2,2.3]){
    const plane=origin(red.pose(t)),to=[(plane.x-284)/.648,(plane.y-181)/.648]
    const arm=pointing(resting(0,0).shoulder,to,.98),[x,y]=tip(arm),[a,b]=arm.wrist
    const off=beside(arm,to)
    assert.ok(off<.02&&x<a&&y<b,t+' '+off)
    assert.ok(wrist(arm)<.3,'wrist '+wrist(arm))
  }
})

// A pen that remembers its clips, for what lies in front of what.
test('His chest ends at the back edge of the desk, and only where a desk is given',async t=>{
  const previous=globalThis.Path2D
  t.after(()=>{globalThis.Path2D=previous})
  globalThis.Path2D=class{constructor(d){this.d=d;this.points=[]} moveTo(...p){this.points.push(p)} lineTo(...p){this.points.push(p)} closePath(){} arc(){} ellipse(){}}
  const {chest,beyond,wood}=await import('../src/overture/arms.ts')
  const drawn=desk=>{
    const list=[],o={globalAlpha:1}
    chest(new Proxy(o,{get:(o,k)=>k in o?o[k]:(...a)=>{
      if(k.startsWith('create'))return {addColorStop(){}}
      list.push([k,...a.map(n=>n instanceof globalThis.Path2D?(n.d??n.points):n)])
    }}),0,0,desk)
    return list
  }
  assert.ok(!drawn().some(([k])=>k==='clip'))
  const desk=[300,.2],list=drawn(desk),first=list.findIndex(([k])=>k==='clip')
  assert.ok(first>=0&&!list.slice(0,first).some(([k])=>k==='fill'||k==='stroke'))
  assert.deepEqual(list[first][1],beyond(desk).points)
  // Both sides meet at the same line.
  assert.deepEqual(beyond(desk).points.slice(0,2),wood(desk).points.slice(0,2))
})

test('His finger never covers the fifth terminal',()=>{
  const rest=resting(0,0),edge=tile(4)[0]
  for(let t=7.4;t<12;t+=1/60)assert.ok(tip(counting(rest,t,tile).arm)[0]>edge-1,'at '+t)
})
