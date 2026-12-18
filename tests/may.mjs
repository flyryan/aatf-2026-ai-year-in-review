import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {may,starts,length,steps,stepAt,fold,command,strikes,enter,typedAt,rowsAt,linkAt} from '../src/may/timing.ts'
import {news,descriptions} from '../src/may/copy.ts'
import {edges,pins,unitPairs,tiltAt,spacing,mx,my,yaw,slant,placement} from '../src/may/pins.ts'
import {arm,lower,upper,span,tool,strip} from '../src/may/folding.ts'
import {arms,keyboard,keysInUse,position,weight} from '../src/may/keyboard.ts'
import {framing} from '../src/may/typingFrame.ts'
import {ring} from '../src/may/field.ts'
import {wingPose} from '../src/may/hall.ts'
import {april} from '../src/april/timing.ts'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b)
const read=file=>readFileSync(file,'utf8')
test('May adds eight dated scenes and 26 supporting reports to the approved April cut',()=>{
  const chapter=JSON.parse(read('research/outline/05.json'))
  const sections=[chapter,...chapter.beats].filter(s=>s.film).sort((a,b)=>a.film.order-b.film.order)
  const refs=['primitive-paper','molmoact2','w32','m44','s24','glasswing-update','w36','m45']
  assert.deepEqual(sections.map(s=>s.refs[0]),refs)
  assert.deepEqual(sections.map(s=>s.film.seconds),[9,10,8,11,25,10,7,13])
  assert.equal(may.start,april.end)
  assert.equal(length,331)
  assert.equal(chapter.seconds,may.end)
  let spent=0
  for(const [i,s] of sections.entries()){
    assert.equal(starts[i],spent)
    assert.ok(news.some(n=>n.at===spent))
    spent+=s.film.seconds
  }
  assert.equal(spent,93)
  assert.deepEqual(descriptions.map(d=>d[0]),news.map(n=>may.start+n.at))
  const html=read('may.html').split('data-sources="238"')[1].split('</dialog>')[0]
  assert.deepEqual(Array.from(html.matchAll(/<section id="story-([^"]+)"/g),m=>m[1]),refs)
  const jumps=Array.from(html.matchAll(/data-jump="(\d+)"[^>]+>.*?May (\d+)<\/button>/g))
  assert.deepEqual(jumps.map(m=>+m[1]),starts.map(t=>t+may.start))
  assert.deepEqual(jumps.map(m=>+m[2]),[1,5,6,19,20,22,28,28])
  assert.equal((html.match(/<details>/g)||[]).length,26)
  assert.match(html,/allenai.org\/blog\/molmoact2/)
  assert.match(html,/14c63373b151/)
  assert.match(html,/May 14 merge/)
  assert.match(html,/exact maximum remains open/)
  assert.match(html,/six pins illustrate the question/)
  assert.match(html,/how much each family actually paid/)
  assert.match(descriptions.at(-1)[1],/before the public preview/)
})

test('The paper, robot arms, light switches and rods stay on the recorded cues',()=>{
  for(let i=1;i<steps.length;i++)assert.equal(steps[i-1]%steps[i],0)
  near(stepAt(0),2.5);near(stepAt(4),4.7)
  near(may.fold+fold.pinch,12);near(may.fold+fold.land,15.94)
  near(may.colossus+rowsAt(0),19.75);near(may.colossus+rowsAt(3),24.25)
  near(linkAt(0),44.4);near(linkAt(6),45.96)
  near(linkAt(7),49.50);near(linkAt(8),49.82)
  assert.ok(linkAt(6)<may.tilt && may.lock<linkAt(7))
})

test('The left compass leg stays on D as the right leg rotates onto E',()=>{
  const project=([x,y])=>[
    mx+spacing*(x*Math.cos(yaw)-y*Math.sin(yaw)),
    my-1+spacing*slant*(x*Math.sin(yaw)+y*Math.cos(yaw))
  ]
  const [dx,dy]=project(pins(0)[3]),[ex,ey]=project(pins(0)[4])
  for(let i=0;i<=153;i++){
    const {angle,span,x,y}=placement(40.36+i/100)
    const c=Math.cos(angle),s=Math.sin(angle)
    near(x-span*c/2-135*s,dx)
    near(y-span*s/2+135*c,dy)
    if(i>=102){
      near(x+span*c/2-135*s,ex)
      near(y+span*s/2+135*c,ey)
    }
  }
})

test('Every slider stop preserves seven unit links and exactly 30° adds both diagonals',()=>{
  for(let i=0;i<=300;i++){
    const points=pins(i/10)
    const count=i===300?9:7
    assert.equal(unitPairs(points),count)
    for(const [j,[u,v]] of edges.entries()){
      const dx=points[u][0]-points[v][0],dy=points[u][1]-points[v][1]
      if(j<count)near(Math.hypot(dx,dy),1)
      else assert.ok(Math.hypot(dx,dy)>1)
    }
  }
  assert.equal(tiltAt(may.tilt),0)
  near(tiltAt((may.tilt+may.lock)/2),15)
  assert.equal(tiltAt(may.lock),30)
})

test('The square lattice draws all 16 distinct points on the circle',()=>{
  const all=[]
  for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++)if(i*i+j*j===65)all.push([i,j])
  assert.equal(ring.length,16)
  assert.deepEqual([...ring].sort(),all.sort())
})

test('The Glasswing butterfly keeps its back to the camera with four rigid wings',()=>{
  const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0)
  const unit=(a,b,c)=>{
    for(const dir of [a,b,c])near(Math.hypot(...dir),1)
    near(dot(a,b),0);near(dot(b,c),0);near(dot(c,a),0)
  }
  for(let i=-49;i<=639;i++){
    const f=wingPose(i/60)
    assert.ok(f.axis[2]>0 && f.normal[2]>0)
    unit(f.base,f.axis,f.normal)
    for(const side of [-1,1])for(const hind of [true,false]){
      const g=f.plane(side,hind)
      unit(g.along,g.axis,g.normal)
    }
  }
})

test('The final explanation stays legible for seven seconds after the last line appears',()=>{
  const last=news.find(s=>s.at===may.field+.1)
  const complete=last.at+last.follow[0]+.42
  assert.ok(may.hall-.42-complete>=7)
  assert.equal(may.start+may.hall,301)
})

test('Each strike types exactly one letter or space, followed by a separate Enter',()=>{
  assert.equal(command.length,strikes.length)
  for(const [i,t] of strikes.entries()){
    assert.equal(typedAt(t-1/60),i)
    assert.equal(typedAt(t),i+1)
  }
  assert.ok(enter-strikes.at(-1)>.4)
  assert.equal(typedAt(enter),command.length)
})

test('Skunky presses the painted keys as the letters appear, holding Shift only for M',()=>{
  const shift=keysInUse[0]
  assert.deepEqual(keyboard.map(k=>k.at),[...strikes,enter])
  for(const k of keysInUse){
    const tip=position(k.at,k.hand).fingers[k.finger]
    near(tip.x,k.x)
    near(tip.y,k.y+1.65)
    near(tip.press,1)
    near(weight(k.at,k),1)
  }
  near(weight(strikes[0],shift),1)
  near(weight(strikes[1],shift),0)
  assert.deepEqual(keyboard.filter((_,i)=>command[i]===' ').map(k=>[k.hand,k.finger]),
    [['left','thumb'],['right','thumb']])
})

test('The windmill, smile, elbows and working keys all fit in the locked shot',()=>{
  for(const w of [320,390,768,1010,1280,1920]){
    for(const aspect of [.4,.46,.5625,.8,1,1.119,1.12,1.33,1.6,16/9,2.66,3.5]){
      const h=w/aspect
      const {k,left,top,bottom}=framing(w,h)
      near(k*(bottom-top),h)
      assert.ok(top<73 && bottom>550 && bottom<1012)
      assert.ok(left<270 && left+w/k>867)
      if(aspect>=1.12)assert.ok(k*(277-left)>w*.41)
    }
  }
})

test('Skunky reaches the keys from his shoulders with constant arm lengths',()=>{
  const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
  for(let frame=0;frame<=660;frame++){
    const t=frame/60
    const left=position(t,'left'),right=position(t,'right')
    for(const p of [left,right]){
      const {wrist,elbow,shoulder}=p.joints
      near(distance(elbow,shoulder),arms[p.hand].upper)
      near(distance(wrist,elbow),arms[p.hand].lower)
      assert.ok(wrist[0]<elbow[0] && elbow[0]<shoulder[0])
      assert.ok(shoulder[1]<elbow[1])
      const {thumb,index,middle,outside}=p.fingers
      assert.ok(Math.hypot(thumb.x-index.x,thumb.y-index.y)>21)
      for(const tip of [outside,index])assert.ok(Math.hypot(tip.x-middle.x,tip.y-middle.y)>6)
      const prev=position(t-1/60,p.hand)
      assert.ok(Math.hypot(p.x-prev.x,p.y-prev.y)<4)
      assert.ok(distance(elbow,prev.joints.elbow)<5)
    }
    for(const l of Object.values(left.fingers))for(const r of Object.values(right.fingers))
      assert.ok(Math.hypot(r.x-l.x,r.y-l.y)>16)
  }
})

test('Both rigid arms keep their corners from the pinch through touchdown',()=>{
  const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
  for(let frame=0;frame<=600;frame++){
    const t=frame/60
    for(const side of [-1,1]){
      const {foot,shoulder,elbow,wrist,contact,open}=arm(t,side)
      near(distance(shoulder,elbow),upper)
      near(distance(elbow,wrist),lower)
      near(distance(wrist,contact),tool)
      assert.ok(elbow[2]>shoulder[2] && contact[2]>foot[2])
      if(t>=fold.pinch&&t<=fold.land){
        near(open,0)
        near(distance(contact,strip(t,side)(span)),0)
      }
      if(t>=fold.rest)near(open,1)
    }
  }
  const high=(fold.lift+fold.land)/2
  assert.ok(strip(high,1)(span)[2]-strip(high,0)(span)[2]>22)
  for(const u of [-1,-.5,0,.5,1]){
    const flat=strip(0,u),done=strip(fold.rest,u)
    assert.deepEqual(flat(0),done(0))
    assert.ok(Math.abs(flat(0)[1]-done(span)[1])<3)
    assert.ok(done(span)[2]>flat(0)[2])
  }
})
