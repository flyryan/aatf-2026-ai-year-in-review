import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {routes,flockSize} from '../src/january/planes.ts'
import {camera} from '../src/january/lens.ts'
import {origin} from '../src/january/glider.ts'

test('January follows the approved opening and keeps its two dates for the proof',()=>{
  const january=JSON.parse(readFileSync('research/outline/01.json','utf8'))
  const shots=january.beats.filter(s=>s.film).sort((a,b)=>a.film.order-b.film.order)
  assert.deepEqual(shots.map(s=>s.refs[0]),['s3','m3','m4','a3'])
  assert.deepEqual(shots.map(s=>s.film.seconds),[11,9,10,10])
  assert.equal(january.seconds,40)
  const page=readFileSync('january.html','utf8')
  for(const t of [0,52,63,72,82])assert.ok(page.includes('data-jump="'+t+'"'))
  assert.ok(page.includes('Jan 6 &amp; 12')||page.includes('Jan 6 & 12'))
  assert.ok(page.includes('December 8, 2025'))
  assert.equal((page.match(/<details>/g)||[]).length,21)
  const score=readFileSync('tools/january-score.py','utf8')
  const rustles=[...score.matchAll(/o\.paper\(([\d.]+)/g)].map(m=>Number(m[1]))
  assert.ok(rustles.every(t=>(t>=52&&t<53)||(t>=57.4&&t<58.6)))
})

test('100 gliders keep their wings through steep turns and two return to the desk',()=>{
  assert.equal(flockSize,100)
  for(const [width,height] of [[1000,562.5],[560,562.5],[492,1096],[780,562.5],[1000,419]]){
    const paths=routes(width,height,width/height<1.12)
    assert.equal(new Set(paths.flock.map(g=>g.id)).size,100)
    assert.deepEqual(paths.returns.map(g=>g.id),[1,0])
    for(const glider of [...paths.flock,...paths.returns]){
      let previous=glider.pose(glider.start)
      for(let step=1;step<=(glider.end-glider.start)*60;step++){
        const t=glider.start+step/60
        const p=glider.pose(t)
        const rate=previous.orientation.angleTo(p.orientation)*180/Math.PI
        assert.ok(rate<13,'sudden roll at '+t+' on plane '+glider.id+' ('+width+')')
        assert.ok(p.position.z<0&&Number.isFinite(origin(p).len))
        const heading=new Vector3(1,0,0).applyQuaternion(p.orientation)
        const stepVector=p.position.clone().sub(previous.position)
        assert.ok(stepVector.dot(heading)>=-.1,'plane flying backwards at '+t)
        previous=p
      }
    }
    const [map,sketch]=paths.returns
    const a=origin(map.pose(6.1)), b=origin(sketch.pose(6.5))
    assert.ok(Math.hypot(a.x-437,a.y-481)<1)
    assert.ok(Math.hypot(b.x-528,b.y-485)<1)
  }
})

test('the windmill shot keeps the sketch registered and follows one smooth path',()=>{
  for(const [w,h] of [[1920,1080],[390,844],[1024,768],[2400,1000]]){
    const home=camera(w,h,0), bloom=camera(w,h,2.4)
    assert.deepEqual(home.p(.7,4,30),bloom.p(.7,4,30))
    let last=home
    for(let i=1;i<=600;i++){
      const now=camera(w,h,i/60)
      assert.ok(now.z>=last.z&&now.z-last.z<.05)
      assert.ok(Math.abs(now.x-last.x)<.012)
      last=now
    }
    assert.ok(last.size(14)/home.size(14)>last.size(30)/home.size(30))
    assert.ok(last.z>10)
  }
})
