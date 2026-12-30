import test from 'node:test'
import assert from 'node:assert/strict'
import {orbit,rows,annotated,bindings,folio,thickness,height,width,axis,release,original,leave,tab,response,pitch} from '../src/october/bindings.ts'
import {origins,pace,answer,timeFor,pennant,center,rise} from '../src/october/ribbons.ts'
import {at} from '../src/september/stage.ts'
import {glass} from '../src/october/cupola.ts'
import {doorway} from '../src/october/comparison.ts'
import {jacket,register} from '../src/october/cases.ts'
import {margin} from '../src/october/margins.ts'
import {bloom,ring} from '../src/october/resonance.ts'
import {folioPose} from '../src/october/folio.ts'
import {stageTime,ids} from '../src/october/timing.ts'
import captions from '../art/october/captions.json' with {type:'json'}

const screens=[[320,780],[412,884],[740,822],[960,810],[1920,1080],[2060,768]]
const length=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]))
const near=(a,b)=>assert.ok(Math.abs(a-b)<.0001,a+' vs '+b)

test('the ETH burst builds continuously into the impact and dies away before the pullback',()=>{
  assert.equal(bloom(-.19),0)
  assert.ok(bloom(-.13)>0)
  assert.ok(bloom(.084)>1)
  assert.equal(bloom(1.58),0)
  for(let frame=-15;frame<0;frame++){
    const d=bloom((frame+1)/60)-bloom(frame/60)
    assert.ok(d>=0&&d<.18)
  }
})

test('both passes through the glass follow its actual rim until it clears all four corners',()=>{
  for(const [w,h] of screens)for(const cut of [164,195]){
    const entry=doorway(w,h,cut-.59)
    near(entry.advance,0)
    near(entry.show,0)
    let r=0
    for(let t=cut-.53;t<cut+.65;t+=.015){
      const {x,y,frame,rx,ry,advance,show}=doorway(w,h,t)
      const [right,mid]=at(frame,glass.x+glass.rx,glass.y)
      near(x+rx,right);near(y,mid)
      const [centre,bottom]=at(frame,glass.x,glass.y+glass.ry)
      near(x,centre);near(y+ry,bottom)
      assert.ok(rx>=r-.01)
      r=rx
      if(advance===1){
        near(show,1)
        for(const X of [0,w])for(const Y of [0,h])assert.ok(Math.hypot((X-x)/rx,(Y-y)/ry)<1)
      }
    }
    near(doorway(w,h,cut+.62).advance,1)
  }
})

test('the red volume clears the shelf before turning and opens around one hinge',()=>{
  const v=bindings.find(v=>v.index===original)
  assert.equal(v.width,thickness)
  assert.equal(v.base-v.top,height)
  const start=folio(163.3)
  near(start.page(0,0)[0],v.x+thickness/2)
  near(start.page(0,0,-thickness)[0],v.x-thickness/2)
  near(start.page(0,0)[1],v.top)
  near(start.page(0,0)[2],0)
  for(let t=163.55;t<169.13;t+=.025){
    const {turn,opening,page}=folio(t)
    const p=page(0,0),q=page(1,0,0,opening)
    near(length(p,page(0,0,-thickness)),thickness)
    near(length(p,page(0,1)),height)
    near(length(p,q),width)
    near(length(p,page(0,0,0,opening)),0)
    if(turn<Math.PI/2)assert.ok(page(1,1,-thickness)[2]>15)
    for(const [w,h] of screens){
      const cam=orbit(w,h,t)
      for(const d of [0,-thickness])for(const i of [0,1])for(const j of [0,1]){
        const {x,y,depth}=cam.flat(...page(i,j,d,d===0?opening:0))
        assert.ok(depth>0&&x>w*.074&&x<w*.964&&y>h*.084&&y<h*.935,[t,w,x,y].join(' '))
      }
    }
  }
})

test('hundreds of distinct bindings respond in order and remain on their shelves',()=>{
  assert.equal(new Set(bindings.map(v=>v.serial)).size,bindings.length)
  for(const {sections} of rows){
    for(const section of sections)for(const [i,v] of section.entries()){
      if(i)assert.ok(section[i-1].x+section[i-1].width/2<v.x-v.width/2)
      assert.equal(response(v,v.arrival-.05).z,v.z)
      assert.notEqual(response(v,v.arrival+.06).z,v.z)
      assert.equal(response(v,v.arrival+1.2).z,v.z)
    }
  }
  assert.ok(stageTime(ids.indexOf('eth'),captions.eth.detailAt)<release+1.3)
  for(const [w,h] of screens){
    const t=171.37,cam=orbit(w,h,t)
    const lit=bindings.filter(v=>{
      const {x,y}=cam.arc(v.x,v.top+80,v.z)
      return v.arrival<t&&x>=0&&x<w&&y>=0&&y<h
    })
    assert.ok(lit.length>400)
  }
})

test('reflected pages lift from their individual spines as the wave arrives',()=>{
  for(const [w,h] of screens){
    for(const v of bindings){
      if(v.range<140||v.range>979||v.serial%6!==1)continue
      const cam=orbit(w,h,v.arrival),origin=cam.arc(v.x,v.top+(v.base-v.top)*.44,v.z)
      const first=margin(cam,v)
      near(first.at.x,origin.x)
      near(first.at.y,origin.y)
      near(first.at.depth,origin.depth)
      near(first.w,0)
      near(margin(cam,v,v.arrival-.1).w,0)
      for(let dt=.1;dt<1.2;dt+=.2){
        const p=margin(orbit(w,h,v.arrival+dt),v)
        assert.ok(p.w>0&&p.at.depth>120)
      }
      near(margin(cam,v,v.arrival+2.1).w,0)
    }
  }
})

test('the returning wave strikes exactly fifty mapped silk roots before they unfurl',()=>{
  assert.equal(annotated.length,50)
  assert.deepEqual(bindings.filter(v=>jacket(v)===jacket(annotated[center])),[annotated[center]])
  const detail=stageTime(ids.indexOf('eth'),captions.eth.follow.detailAt)
  assert.ok(detail>Math.max(...annotated.map(v=>timeFor(v.index)))+.3)
  for(const v of annotated){
    const {x,top,index}=v
    assert.deepEqual([x,top],origins[index])
    if(index===center)continue
    const t=answer+v.echo/pace
    assert.ok(timeFor(index)>t&&timeFor(index)<t+.18)
    assert.ok(response(v,t+.08).stress>.70)
    const cam=orbit(1330,811,t)
    const p=ring(cam,t,Math.atan2(top-424+rise,x-axis))
    const q=cam.arc(x,top,24)
    near(p.x,q.x);near(p.y,q.y)
  }
  for(const [w,h] of screens){
    const t=180.94,cam=orbit(w,h,t)
    for(const v of annotated){
      const a=pennant(v.index,t,0),p=cam.arc(v.x,v.top,v.z)
      const [x,y]=tab(cam,v,a.wind)(a.x,a.y,0)
      near(x,p.x);near(y,p.y)
      assert.ok(x>w*.03&&x<w*.98&&y>h*.10&&y<h*.83)
      if(w/h>1.12)assert.ok(x>w*.43)
    }
  }
})

test('the returning volume stays attached to the same shelf through takeoff',()=>{
  const v=annotated[center]
  for(const [w,h] of screens){
    const t=leave,cam=orbit(w,h,t),pose=folioPose(w,h,t)
    const top=cam.arc(v.x,v.top,0),s=w/cam.frame.width
    near(pose.x-90*pose.unit*pose.ratio-.5*thickness*s,top.x)
    near(pose.y-112*pose.unit,top.y)
    near(pose.unit*230,(v.base-v.top)*s)
  }
})
test('the camera climbs three tiers to the reaction without moving either book',()=>{
  const v=bindings.find(v=>v.index===original),f=annotated[center]
  assert.equal(v.x,f.x)
  assert.equal(v.top-f.top,rise)
  for(const [w,h] of screens){
    let last=orbit(w,h,171)
    for(let i=1;i<=431;i++){
      const cam=orbit(w,h,171+i/60)
      for(const u of [v,f]){
        const a=cam.arc(u.x,u.top+80,u.z)
        const b=last.arc(u.x,u.top+80,u.z)
        if(a.y<1.05*h&&a.y>=-.05*h)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.031*h)
      }
      last=cam
    }
    const start=orbit(w,h,177)
    assert.ok(start.arc(v.x,v.top,0).y>h)
    assert.equal(start.reaction,true)
  }
})

// The way three corners of a cut turn on screen tells which of its two
// faces the camera sees. Only what stands on that side may cover the rest.
test('every volume is painted before its neighbour towards the camera, wherever the camera goes',()=>{
  const turned=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x)
  let cuts=0
  for(const [w,h] of screens)for(let t=163.02;t<184;t+=.11){
    const cam=orbit(w,h,t),{list,bodies}=register(cam)
    assert.equal(new Set(bodies).size,list.length)
    const turn=new Map(bodies.map((b,i)=>[b.v,i]))
    let above=[]
    for(const {sections,shelf} of rows){
      const seen=sections.flat().filter(v=>turn.has(v))
      for(const [i,b] of seen.entries()){
        const a=seen[i-1]
        if(!a)continue
        const x=(a.x+a.width/2+b.x-b.width/2)/2
        const side=turned(cam.arc(x,b.base,7),cam.arc(x,b.base,-128),cam.arc(x,b.top,7))
        assert.equal(turn.get(a)<turn.get(b),side<0,[w,h,t,x].join(' '))
        cuts++
      }
      if(above.length&&seen.length){
        const y=shelf-pitch
        const side=turned(cam.arc(axis,y,7),cam.arc(axis,y,-128),cam.arc(axis+80,y,7))
        const [high,low]=[above,seen].map(row=>row.map(v=>turn.get(v)))
        assert.ok(side<0?Math.max(...high)<Math.min(...low):Math.max(...low)<Math.min(...high),[w,h,t,y].join(' '))
      }
      above=seen
    }
  }
  assert.ok(cuts>100000)
})
