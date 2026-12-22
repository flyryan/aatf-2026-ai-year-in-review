import {test} from 'node:test'
import assert from 'node:assert/strict'
import {composition,dolly,pulled,seated,volume} from '../src/october/sky/catalog.ts'
import {agent,answered,arrivals,asked,attention,domes,drops,flag,flagHeight,flags,folded,hinge,hit,loose,
  mount,passes,passLength,radius,rest,screw,screws,sentry,spark} from '../src/october/sky/watch.ts'
import captions from '../art/october/captions.json' with {type:'json'}
import edit from '../art/october/cues.json' with {type:'json'}

const sizes=[[390,844],[844,390],[1024,768],[1024,1024],[1280,720],[2560,1080]]
const {start,stage}=edit.shots.find(s=>s.id==='monitor')
const end=edit.shots.find(s=>s.id==='physics').start-start+stage

test('Four screws come out before the monitor drops, and all of it stays on the desk',()=>{
  assert.equal(screws.length,4)
  for(const [i,s] of screws.entries()){
    assert.ok(s.at>stage&&s.at<=loose)
    const {clip,land}=drops[i]
    assert.ok(s.at<clip&&clip<land&&land<asked)
    // It leaves the plate from its own hole, without a jump at either contact.
    for(const at of [s.at,clip,land]){
      const a=screw(i,at-1e-5),b=screw(i,at+1e-5)
      assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.05,'screw '+i+' at '+at)
    }
    const a=screw(i,59),b=screw(i,60)
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.angle-b.angle)<.01)
  }
  assert.equal(sentry(stage).x,mount[0])
  let p=sentry(stage)
  for(let t=stage;t<61;t+=.004){
    const q=sentry(t)
    assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<4.8&&Math.abs(p.angle-q.angle)<.09,'monitor at '+t)
    p=q
  }
  assert.ok(sentry(rest).x-mount[0]>150&&sentry(rest).y-mount[1]>150)
  assert.deepEqual(sentry(rest),sentry(end))
})

test('The monitor goes dark and the light keeps running before anyone asks',()=>{
  assert.equal(attention(54.6),1)
  assert.equal(attention(asked),0)
  assert.ok(hit<asked&&asked+1<answered&&answered+1.5<folded)
  // Watched passes, then several with nothing above them.
  assert.ok(passes.filter(p=>p>stage&&p+passLength<screws[0].at).length>=1)
  assert.ok(passes.filter(p=>p>loose&&p+passLength<end).length>=3)
  for(const [at,i] of arrivals)assert.ok(Math.abs(spark(at+(i===2?-1e-6:1e-6))-domes[i][0])<.01)
})

test('The question and the denial are both up long enough to read',()=>{
  assert.equal(flag(asked,0),0)
  assert.equal(flag(answered,1),0)
  for(let t=asked+.35;t<folded;t+=.02)assert.ok(Math.abs(flag(t,0)-1)<.05)
  for(let t=answered+.35;t<folded;t+=.02)assert.ok(Math.abs(flag(t,1)-1)<.05)
  assert.ok(flag(end-.8,0)<.001&&flag(end-.8,1)<.001)
  // The insect must not cover the lettering once the answer has settled.
  for(let t=answered+.3;t<folded;t+=.02){
    const {x,y,scale}=agent(t)
    assert.ok(flags.every(f=>Math.abs(x-f.x)>f.width/2-8+9*scale||y<hinge-flagHeight-9*scale),'agent at '+t)
  }
})

test('The headline names the code without claiming the agent removed its own monitor',()=>{
  const {stamp,lines,action}=captions.monitor
  const words=lines.map(s=>s.replace(/^[*+]/,'')).join(' ')
  assert.match(stamp,/October 6$/)
  assert.match(words,/safety monitor from OpenAI code/)
  assert.doesNotMatch(words+action,/\b(its|their) own monitor|because|in order to|tried to hide/i)
  assert.match(words,/couldn’t yet explain why/)
  assert.match(action,/October 20/)
})

test('The machine and the insect clear the captions and the edges',()=>{
  for(const [w,h] of sizes){
    const {x,y,unit}=composition(w,h),tall=w/h<1.12
    for(let t=54.1;t<folded;t+=.05){
      const m=dolly(t),k=unit/m.width
      const place=(u,v)=>[x+k*(u+m.x),y+k*(v+m.y)]
      const [left,top]=place(flags[0].x-flags[0].width/2,hinge-flagHeight)
      assert.ok(left>w*(tall?0:.43)&&top>h*(tall?.37:0),`${w}×${h} at ${t}`)
      const eye=sentry(t),[right,low]=place(eye.x+radius,eye.y+radius)
      assert.ok(right<w&&low<h*(tall?.92:.97),`${w}×${h} monitor at ${t}`)
      if(t<54.7)continue
      const bug=agent(t)
      assert.ok(y+unit*(bug.y-13*bug.scale)>h*(tall?.33:0),`${w}×${h} agent at ${t}`)
    }
  }
})

test('The same book leaves the shelf and lands with its spine on the gutter',()=>{
  assert.equal(volume(pulled-.06).visible,0)
  assert.ok(pulled>answered+1.5)
  let p=volume(pulled)
  for(let t=pulled;t<=seated;t+=.01){
    const q=volume(t)
    assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<6&&q.width>=p.width-1e-6,'book at '+t)
    p=q
  }
  const {x,y,width,roll,yaw}=volume(seated)
  assert.equal(width,208)
  assert.equal(x-width/2,0)
  assert.equal(y,0)
  assert.equal(Math.hypot(roll,yaw),0)
  for(const [w,h] of sizes){
    const {x,y,unit}=composition(w,h)
    assert.ok(x-unit*width>w*(w/h<1.12?0:.43))
    assert.ok(y-unit*198>h*(w/h<1.12?.37:0))
    assert.ok(x+unit*width<w)
    assert.ok(y+unit*187<h*.895)
  }
})
