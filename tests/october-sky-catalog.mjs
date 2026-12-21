import {test} from 'node:test'
import assert from 'node:assert/strict'
import {composition,count,costs,facts,landings,volume} from '../src/october/sky/catalog.ts'
import {paperTop} from '../src/october/sky/receipt.ts'

test('Eight impacts seat four books each before the first cost lands',()=>{
  assert.equal(count,32)
  assert.equal(facts,6)
  assert.deepEqual(landings,[52.9,53.2,53.46,53.67,53.86,54.01,54.14,54.25])
  const locations=new Set()
  for(let i=0;i<count;i++){
    const beat=landings[7-i%8]
    const {x,y,open,visible,yaw}=volume(beat,i)
    assert.equal(open,1)
    assert.equal(visible,1)
    assert.equal(Math.abs(yaw),0)
    assert.ok(volume(beat-.1,i).yaw>0)
    assert.ok(beat<costs[0].time)
    assert.ok(Math.abs(volume(60.5,i).x-x)<1e-9)
    assert.ok(Math.abs(volume(60.5,i).y-y)<1e-9)
    locations.add([x,y].map(Math.round).join(','))
  }
  assert.equal(locations.size,count)
})

test('The receipt keeps all three per-run estimates and reuses the six-fact slips',()=>{
  assert.deepEqual(costs.map(c=>[c.time,c.amount]),[[54.6,'$36.21+'],[56.95,'$1.24'],[59.27,'47¢']])
  assert.equal(paperTop(54),151)
  assert.deepEqual(costs.map(c=>paperTop(c.time)),[83,52,21])
  assert.equal(paperTop(60.5),21)
  for(let i=0;i<count;i++){
    assert.equal(volume(costs[0].time,i).slip,0)
    assert.equal(volume(costs[1].time,i).slip,1)
    const reused=volume(costs[1].time+.26+(count-1-i)*.054,i)
    assert.equal(reused.reuse,1)
    assert.equal(reused.slip,1)
    assert.equal(volume(costs[2].time,i).reuse,0)
  }
})

test('The same glint becomes a book without jumping into or off the shelf',()=>{
  for(let i=0;i<count;i++){
    let p=volume(51.13,i)
    assert.equal(p.open,0)
    for(let j=1;j<=1072;j++){
      const q=volume(51.13+j/100,i)
      assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<6,'book '+i+' at '+j)
      p=q
    }
    assert.equal(p.visible,i===count-1?1:0)
  }
})

test('The last cover lands with its spine on the gutter and clears the captions',()=>{
  const {x,y,width,roll,yaw}=volume(61.85,count-1)
  assert.equal(width,208)
  assert.equal(x-width/2,0)
  assert.equal(y,0)
  assert.equal(Math.hypot(roll,yaw),0)
  for(const [w,h] of [[390,844],[844,390],[1024,768],[1024,1024],[1280,720],[2560,1080]]){
    const {x,y,unit}=composition(w,h)
    assert.ok(x-unit*width>w*(w/h<1.12?0:.43))
    assert.ok(y-unit*198>h*(w/h<1.12?.37:0))
    assert.ok(x+unit*width<w)
    assert.ok(y+unit*187<h*.895)
  }
})
