import test from 'node:test'
import assert from 'node:assert/strict'
import {folders,papers,manuscript} from '../src/october/catalogue.ts'
import {aperture,crane,deskCamera,opening,crown,radius} from '../src/october/cupola.ts'
import {irisSize} from '../src/october/iris.ts'
import {recognize,three} from '../src/october/witness.ts'
import {again,burning,desks,home,lay,morning} from '../src/october/desks.ts'
import {hours,elapsed,pivot,turnover} from '../src/october/chronometer.ts'
import {first,second,inch,gauge,contact} from '../src/october/tiling.ts'
import {pose,dusk} from '../src/october/manuscripts.ts'
import {ignition} from '../src/october/light.ts'
import {at} from '../src/september/stage.ts'
import {seals,spark} from '../src/october/august.ts'
import {panel} from '../src/october/stacks.ts'
import {track} from '../src/october/cards.ts'
import {ids} from '../src/october/timing.ts'

const screens=[[320,780],[412,884],[740,822],[960,810],[1920,1080],[2060,768]]

test('the release counts individual manuscripts inside the numbered October 6 folders',()=>{
  assert.deepEqual(folders.slice(0,3),[['001',1],['002',3],['003',3]])
  assert.equal(folders.length,372)
  assert.equal(papers.length,722)
  assert.equal(new Set(papers.map(p=>p.seed)).size,722)
  assert.equal(folders.at(-1)[0],'377')
  const skip=Array.from({length:377},(_,i)=>i+1).filter(n=>!folders.some(([id])=>+id===n))
  assert.deepEqual(skip,[45,61,70,123,163])
  assert.deepEqual([1,2,3,4].map(k=>folders.filter(([,n])=>n===k).length),[205,96,36,13])
})
test('one moving page per slot spells out the number across the entire held beat',()=>{
  assert.equal(new Set(papers.map(p=>p.slot)).size,papers.length)
  assert.deepEqual([-1,0,1].map(n=>papers.filter(p=>Math.round(p.slot.x/2.4)===n).length),[210,256,256])
  for(const t of [39,40.15,42.63,43.64]){
    for(const [w,h] of screens){
      const cam=crane(w,h,t)
      const leaves=papers.map(p=>pose(p,t,cam))
      for(const {leaf,at,radius:r} of leaves){
        assert.equal(leaf.alpha,1)
        assert.equal(leaf.set,1)
        assert.equal(leaf.lift,0)
        assert.ok(at.x-r>w*.034&&at.x+r<w*.96)
        assert.ok(at.y-r>h*.193&&at.y+r<h*.796)
      }
      // Adjacent centres must remain distinct, including during the
      // ripple that passes along the thousands of little paper edges.
      if(w!==1920)continue
      for(let i=0;i<leaves.length;i++)for(let j=i+1;j<leaves.length;j++){
        const a=leaves[i],b=leaves[j]
        const d=Math.max(Math.abs(a.at.x-b.at.x),.8*Math.abs(a.at.y-b.at.y))
        assert.ok(d>.475*(a.radius+b.radius))
      }
    }
  }
})

test('the full wave comes down through the skylight, led by the three papers in 003',()=>{
  const leads=papers.filter(p=>p.hero)
  assert.equal(leads.length,3)
  assert.ok(Math.min(...papers.filter(p=>!p.hero).map(p=>p.release))>leads.at(-1).release)
  for(const p of papers){
    const {x,y,z,alpha,width}=manuscript(p,p.release)
    assert.equal(y,crown)
    assert.equal(alpha,1)
    // Inscribed radius of the twelve-sided inlet, with the entire
    // half diagonal of each 4:5 page inside the leading edges.
    const clearance=Math.min(opening,irisSize(p.release).tip*Math.cos(Math.PI/12))
    assert.ok(Math.hypot(x,z)+width*.81<clearance)
    assert.ok(manuscript(p,p.release-.1).y>crown)
    assert.ok(manuscript(p,p.release+.1).y<crown)
    for(let t=p.release+.3;t<39;t+=.114)assert.ok(manuscript(p,t).y<crown)
  }
})

test('the hour hand seats three times, then the same spindle turns to reveal the puzzle',()=>{
  assert.equal(elapsed(hours[0]-1),0)
  for(const [i,t] of hours.entries())assert.equal(elapsed(t),i)
  for(let t=46;t<52.4;t+=1/60)assert.ok(elapsed(t+1/60)>=elapsed(t))
  const face=t=>pivot(crane(1280,720,t),t)
  assert.ok(face(turnover[0]).turn>.98)
  assert.ok(face(turnover[1]).turn<-.98)
  for(let t=56.77;t<60;t+=1/60){
    const {x,y}=gauge(t)
    assert.ok(Math.abs(Math.hypot(x-first.x,y-first.y)-inch)<1e-7)
  }
  assert.equal(first.ink,second.ink)
  assert.ok(Math.hypot(second.x-gauge(contact).x,second.y-gauge(contact).y)<1e-6)
})

test('the three illustrations rise from the corresponding manuscripts and stay clear of type',()=>{
  const list=papers.filter(p=>['146','148','153'].includes(p.id))
  assert.deepEqual(list.map(p=>p.id),['146','148','153'])
  for(const [w,h] of screens)for(const [i,p] of list.entries()){
    // From the moment all three hang there until the first one leaves.
    for(let t=three[i];t<73.3;t+=.05){
      const cam=crane(w,h,t)
      const {at,radius,detail,leaf}=pose(p,t,cam)
      assert.equal(detail,1)
      assert.equal(leaf.alpha,1)
      const narrow=w/h<1.12
      assert.ok(at.x-radius*.51>w*(narrow?.03:.46)&&at.x+radius*.51<w*.99)
      assert.ok(at.y-radius*.63>h*(narrow?.346:.077)&&at.y+radius*.63<h*.923)
    }
  }
})

test('three proofs land with their recorded sounds, then the lamps go out and one comes back on',()=>{
  const own=desks.filter(d=>d.bay===home.bay&&d.story===home.story)
  assert.equal(desks.length,128);assert.equal(own.length,1)
  const [first]=own
  assert.deepEqual(recognize,[65.74,66.57,67.44])
  assert.equal(first.land,recognize[0])
  assert.deepEqual(desks.map(d=>d.land).sort((a,b)=>a-b).slice(0,2),recognize.slice(0,2))
  assert.ok(desks.some(d=>d.land===recognize[2]))
  for(const d of desks){
    assert.equal(burning(d,morning),0)
    assert.equal(burning(d,first.land-.6),1)
    // Nobody’s light goes out before the proof lies on the desk.
    assert.equal(burning(d,d.land),1);assert.ok(d.out>d.land)
    assert.equal(burning(d,again),0)
    assert.equal(burning(d,again+.4),d===first?1:0)
  }
  // The lamp returns while Duminil-Copin’s line is up, after time to read it.
  const [line,after]=track.filter(cue=>ids[cue.shot]==='witness')
  assert.ok(again>line.card.detailAt+1.5&&again+.4<after.at-2)
})

test('a picture laid in perspective is cut on whole pixels, without a gap',()=>{
  // Cut anywhere else, WebKit leaves out a strip that leans right and drops
  // further than it is tall. The falling sheet was only an outline there.
  for(const [width,height] of [[496,640],[248,320],[2048,1056],[62,33]])for(const [rows,cols,from] of [[26,1,0],[35,1,0],[1,3,0],[7,3,.37]]){
    const cuts=[],c={save(){},restore(){},transform(){},drawImage(im,...a){cuts.push(a)}}
    lay(c,{width,height},(u,v)=>({x:400*u+40*v,y:60*u+420*v,depth:2+v}),rows,cols,from)
    assert.ok(cuts.length>=Math.min(rows,Math.floor(height*(1-from)))*cols)
    for(const [x,y,w,h] of cuts){
      for(const n of [x,y,w,h])assert.ok(Number.isInteger(n),width+'x'+height+' '+[x,y,w,h])
      assert.ok(w>0&&h>0&&x+w<=width&&y+h<=height)
    }
    const top=Math.round(height*from),seen=new Set
    for(const [x,y,w,h] of cuts)for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)seen.add(j*width+i)
    assert.equal(seen.size,width*(height-top))
  }
})

test('the loose pages go dark with the lamps and catch the light again under the opening',()=>{
  for(const t of [40,60,67.4,75.5])assert.equal(dusk(t),0)
  // This is also what keeps the rush of pages below three flashes a second.
  for(let t=69.3;t<74.3;t+=.1)assert.equal(dusk(t),12)
})

test('the camera stands close enough to read the notebook before the proof covers it',()=>{
  for(const [w,h] of screens){
    const own=desks.find(d=>d.bay===home.bay&&d.story===home.story)
    for(let t=64.65;t<65.7;t+=.05){
      const cam=crane(w,h,t),desk=cam.project(Math.sin(own.a)*(radius-.45),own.floor+1,Math.cos(own.a)*(radius-.45))
      assert.ok(desk.depth>.5&&desk.depth<2.6)
      assert.ok(desk.x>w*(w/h<1.12?.2:.5)&&desk.x<w*.9&&desk.y>h*.35&&desk.y<h*.85)
    }
  }
})

test('the moving roof registers with the fixed brass aperture at the shot boundary',()=>{
  for(const [w,h] of screens){
    const eye=crane(w,h,82),f=aperture(w,h,82)
    for(let i=0;i<32;i++){
      const a=Math.PI*2*i/32
      const projected=eye.ring(a-eye.axis,opening,crown)
      const [x,y]=at(f,500+345.7*Math.sin(a),371+335.2*Math.cos(a))
      assert.ok(Math.hypot(projected.x-x,projected.y-y)<1e-6)
    }
  }
})
test('the advancing sweep lights every page when it is in its place',()=>{
  for(const p of papers){
    const t=ignition(p)
    assert.ok(t>p.settle&&t<p.leave)
    assert.ok(t>=38.96&&t<=40.52)
    const lit=manuscript(p,t)
    assert.equal(lit.alpha,1)
  }
})

test('ten marks lift off their own desk positions and reach the open roof in order',()=>{
  assert.equal(seals.length,10)
  assert.ok(seals.at(-1).inked<seals[0].rise)
  assert.ok(seals.at(-1).arrive<papers.find(p=>p.hero).release)
  for(const [w,h] of screens)for(const s of seals){
    const start=crane(w,h,s.rise),end=crane(w,h,s.arrive)
    assert.deepEqual(spark(start,s,s.rise),at(deskCamera(w,h,s.rise),...s.origin))
    const target=end.project(0,crown,0)
    const [x,y]=spark(end,s,s.arrive)
    assert.ok(Math.hypot(x-target.x,y-target.y)<1e-7)
    let p=spark(start,s,s.rise)
    for(let frame=1;frame/60<s.arrive-s.rise;frame++){
      const t=s.rise+frame/60
      const [u,v]=spark(crane(w,h,t),s,t)
      assert.ok(u>0&&u<w&&v>0&&v<h)
      assert.ok(Math.hypot(u-p[0],v-p[1])<h*.019)
      p=[u,v]
    }
  }
})

test('the lamp and August pages stay on the same desk and clear the controls on wide and narrow screens',()=>{
  for(const [w,h] of screens){
    const f=deskCamera(w,h,22.07)
    const fraction=(x,y)=>[(x-f.left)/f.width,(y-f.top)/f.width*w/h]
    const [x,y]=fraction(593,638)
    assert.ok(x>.44&&x<.93&&y<.9)
    const [face,forehead]=fraction(689,224)
    assert.ok(face<.89&&forehead>(w/h<1.12?.39:.1))
    for(let i=0;i<148;i++){
      const shot=deskCamera(w,h,19+i/30)
      assert.ok(shot.left+shot.width<1000)
    }
  }
})

// Hundreds of these panels stand in one frame, and under a slanted clip each
// one costs Safari twenty times as much.
test('the small painted panels are cut once along the diagonal, without a gap, and drawn without a clip',t=>{
  const previous=globalThis.document
  t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous})
  const cuts=[]
  const canvas=()=>{
    const points=[],c=new Proxy({canvas:{}},{get:(o,k)=>k in o?o[k]:k==='moveTo'||k==='lineTo'?(x,y)=>points.push([x,y]):()=>{}})
    cuts.push(points)
    return {getContext:()=>Object.assign(c,{canvas:{points}})}
  }
  globalThis.document={createElement:canvas}
  const calls=[]
  const screen=new Proxy({},{get:(o,k)=>(...a)=>calls.push([k,...a])})
  const im={width:216,height:388},corner=(x,y)=>({x,y,depth:1})
  for(let i=0;i<3;i++)panel(screen,im,corner(10,10),corner(90,14),corner(91,200),corner(9,210))
  assert.equal(calls.filter(([k])=>k==='clip').length,0)
  const drawn=calls.filter(([k])=>k==='drawImage').map(([,half])=>half.points)
  assert.equal(drawn.length,6)
  assert.equal(cuts.length,2)
  // The large cover is there once, so its copies would only take up room.
  const cover={width:798,height:1056}
  panel(screen,cover,corner(10,10),corner(90,14),corner(91,200),corner(9,210))
  assert.equal(calls.filter(([k,im])=>k==='drawImage'&&im===cover).length,2)
  assert.equal(cuts.length,2)
  const [first,second]=drawn
  const inside=(shape,x,y)=>{
    const s=shape.map(([a,b],i)=>{const [d,e]=shape[(i+1)%3];return (d-a)*(y-b)-(e-b)*(x-a)})
    return s.every(v=>v>=0)||s.every(v=>v<=0)
  }
  for(let y=.5;y<388;y+=3)for(let x=.5;x<216;x+=2){
    const past=(x/216+y/388-1)*216*388/Math.hypot(216,388)
    assert.equal(inside(first,x,y),past<4,'first half at '+x+', '+y)
    assert.equal(inside(second,x,y),past>=0,'second half at '+x+', '+y)
  }
})
