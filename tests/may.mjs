import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {may,starts,length,steps,stepAt,stampAt,rowsAt,linkAt} from '../src/may/timing.ts'
import {news,descriptions} from '../src/may/copy.ts'
import {edges,pins,unitPairs,tiltAt,spacing,mx,my,yaw,slant,placement} from '../src/may/pins.ts'
import {ring} from '../src/may/field.ts'
import {wingPose} from '../src/may/hall.ts'
import {april} from '../src/april/timing.ts'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b)
const read=file=>readFileSync(file,'utf8')
test('May adds eight dated scenes and 25 supporting reports to the approved April cut',()=>{
  const chapter=JSON.parse(read('research/outline/05.json'))
  const sections=[chapter,...chapter.beats].filter(s=>s.film).sort((a,b)=>a.film.order-b.film.order)
  const refs=['primitive-paper','global5','w32','m44','s24','glasswing-update','w36','m45']
  assert.deepEqual(sections.map(s=>s.refs[0]),refs)
  assert.deepEqual(sections.map(s=>s.film.seconds),[9,10,8,11,21,10,7,13])
  assert.equal(may.start,april.end)
  assert.equal(length,327)
  assert.equal(chapter.seconds,may.end)
  let spent=0
  for(const [i,s] of sections.entries()){
    assert.equal(starts[i],spent)
    assert.ok(news.some(n=>n.at===spent))
    spent+=s.film.seconds
  }
  assert.equal(spent,89)
  assert.deepEqual(descriptions.map(d=>d[0]),news.map(n=>may.start+n.at))
  const html=read('may.html').split('data-sources="238"')[1].split('</dialog>')[0]
  assert.deepEqual(Array.from(html.matchAll(/<section id="story-([^"]+)"/g),m=>m[1]),refs)
  const jumps=Array.from(html.matchAll(/data-jump="(\d+)"[^>]+>.*?May (\d+)<\/button>/g))
  assert.deepEqual(jumps.map(m=>+m[1]),starts.map(t=>t+may.start))
  assert.deepEqual(jumps.map(m=>+m[2]),[1,4,6,19,20,22,28,28])
  assert.equal((html.match(/<details>/g)||[]).length,25)
  assert.match(html,/May 14 merge/)
  assert.match(html,/exact maximum remains open/)
  assert.match(html,/six pins illustrate the question/)
  assert.match(html,/how much each family actually paid/)
  assert.match(descriptions.at(-1)[1],/before the public preview/)
})

test('The paper, ledger, light switches and rods stay on the recorded cues',()=>{
  for(let i=1;i<steps.length;i++)assert.equal(steps[i-1]%steps[i],0)
  near(stepAt(0),2.5);near(stepAt(4),4.7)
  near(may.ledger+stampAt(0),13);near(may.ledger+stampAt(3),14.38)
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
