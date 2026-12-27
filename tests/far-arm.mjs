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

test('Skunky’s finger touches the fifth terminal as it lights, and aims at the others',()=>{
  const rest=resting(0,0)
  const last=counting(rest,startTimes[4],tile),[x,y]=tip(last.arm),[u,v]=tile(4)
  assert.ok(Math.abs(x-u)<1.5&&Math.abs(y-v)<9,[x,y,u,v]+'')
  for(let i=1;i<4;i++){
    const {arm}=counting(rest,startTimes[i]+.1,tile),off=beside(arm,tile(i))
    // A little over it, or the glass would hide his other fingers.
    assert.ok(off<.17,i+' '+off)
    assert.ok(tip(arm)[0]>tile(i)[0]+30,'the finger stays clear of the row')
  }
  assert.deepEqual(counting(rest,7.3,tile),{arm:rest,light:0})
  assert.deepEqual(counting(rest,12,tile),{arm:rest,light:0})
})

test('He reaches for the row once, for the fifth terminal, and holds back for the others',()=>{
  const rest=resting(0,0),edge=tile(4)[0],last=startTimes[4],gap=t=>tip(counting(rest,t,tile).arm)[0]-edge
  // While the others light he only drifts: no pushes, and never near the row.
  const held=[];for(let t=startTimes[1]+.1;t<last-.62;t+=1/60)held.push(gap(t))
  assert.ok(Math.min(...held)>20,'too near '+Math.min(...held))
  held.forEach((x,i)=>assert.ok(!i||Math.abs(x-held[i-1])<.35,'a push at '+i))
  // Then he draws back a little, and comes on in one go.
  const from=Math.max(gap(last-.38),gap(last-.36))
  assert.ok(from>held.at(-1)+3&&from<held.at(-1)+10,'draws back '+(from-held.at(-1)))
  for(let t=last-.34,before=gap(last-.36);t<last;t+=1/60){const x=gap(t);assert.ok(x<=before+.01,'draws back at '+t);before=x}
  // The tip is there as the window starts to light, not before. It rests, then lets go sideways.
  assert.ok(gap(last-.15)>1.5&&gap(last-.04)<.5)
  for(let t=last;t<last+.2;t+=1/60)assert.ok(Math.abs(gap(t))<.5,'it leaves at '+t)
  const at=t=>tip(counting(rest,t,tile).arm),[x,y]=at(last),[u,v]=at(last+.4)
  assert.ok(u-x>5&&Math.abs(v-y)<u-x,'he slides down the edge')
})

test('His paw gets brighter when a terminal lights, and not before',()=>{
  const rest=resting(0,0),light=t=>counting(rest,t,tile).light
  for(const at of startTimes.slice(2)){
    assert.ok(Math.abs(light(at-.1)-light(at-.3))<.005,'too early for '+at)
    assert.ok(light(at+.09)>light(at-.1)+.05,'none for '+at)
  }
})

test('His wrist stays straight while he points',()=>{
  const rest=resting(0,0)
  for(let t=8.4;t<10.4;t+=1/60)assert.ok(wrist(counting(rest,t,tile).arm)<.2,'at '+t)
})

test('His far arm leaves the desk and comes home without a jump, in a new shape every frame',()=>{
  const rest=resting(0,0)
  let before=counting(rest,7.3,tile),quick=0
  for(let t=7.3;t<12;t+=1/60){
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
    if(t>7.6&&t<8.1||t>10.7&&t<11.5)assert.ok(far(tip(arm),tip(past))>.2,'still at '+t)
    before=now
  }
  assert.ok(quick>8)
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
