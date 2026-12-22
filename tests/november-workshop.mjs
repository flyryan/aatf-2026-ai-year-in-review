import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import sharp from 'sharp'

const json=async file=>JSON.parse(await readFile('art/november/workshop/'+file+'.json','utf8'))
test('Workshop sets have verified OpenRouter receipts and both playback formats',async()=>{
  const {masters,totalUSD}=await json('usage')
  assert.equal(totalUSD,Number(masters.reduce((a,b)=>a+b.costUSD,0).toFixed(8)))
  assert.equal(masters.length,new Set(masters.map(m=>m.name)).size)
  for(const m of masters){
    const spec=await json(m.name)
    assert.equal(m.provider,'OpenRouter')
    assert.equal(m.model,'google/gemini-nano-banana-3')
    assert.match(m.sha256,/^[a-f0-9]{64}$/)
    for(const ext of ['avif','webp']){
      const path='public/november/workshop/'+m.name+'.'+ext
      const im=await sharp(path).metadata()
      assert.equal(im.width,spec.width,path)
      assert.equal(im.height,Math.round(m.height*im.width/m.width),path)
      assert.equal(im.hasAlpha,spec.transparent,path)
    }
  }
})
import {smooth} from '../src/stage/math.ts'
import {hits,pending} from '../src/november/workshop/timing.ts'
import {benchView} from '../src/november/workshop/voice.ts'
import {faceX,faceY,pose,trace} from '../src/november/workshop/speaker.ts'
import {reviewView,falling} from '../src/november/workshop/review.ts'
import {at} from '../src/november/workshop/stage.ts'

const formats=[[1280,720],[390,844],[1024,768],[800,800],[1720,720]]
function safe(f,[x,y]){
  const p=at(f,x,y),narrow=f.w/f.h<1.12
  const u=p[0]/f.w,v=p[1]/f.h
  assert.ok(u>=(narrow?.017:.42)&&u<.995&&v>=(narrow?.352:.022)&&v<.978,
    f.w+'×'+f.h+' projected '+[x,y]+' outside the visible stage at '+[u,v])
}

test('Each speaker reply faces the viewer, then the back turns on a stationary axle',()=>{
  for(const t of hits.speaker){
    assert.equal(pose(t).side,1)
    for(const [w,h] of formats)safe(benchView(w,h,t),pose(t).world([0,0]))
  }
  for(let i=0;i<=120;i++){
    const p=pose(4+i/60)
    assert.ok(Math.abs(p.sy**2+(p.offset/24)**2-1)<1e-10)
    assert.deepEqual(p.world([0,0]),[faceX,faceY+p.offset])
  }
  assert.equal(pose(5.5).side,-1)
})

test('The macro camera follows the same copper lead all the way to the monitor',()=>{
  assert.deepEqual(trace(0),[-76,27])
  assert.deepEqual(trace(1),[17,0])
  for(const [w,h] of formats)for(let i=0;i<=72;i++){
    const t=hits.trace[0]+i/60
    const point=pose(t).world(trace(smooth(...hits.trace,t)))
    const f=benchView(w,h,t)
    safe(f,point)
    if(t>=6.41)assert.ok(Math.abs(at(f,...point)[0]/w-(w/h<1.12?.5:.71))<1e-8)
  }
})

test('The queue counts proposed fixes and never clears or approves them',()=>{
  let previous=0
  for(let i=0;i<320;i++){
    const count=pending(8+i/60)
    assert.ok(count>=previous&&count<=948)
    previous=count
  }
  assert.equal(pending(8.3),0)
  assert.equal(pending(11),948)
  assert.equal(pending(13.2),948)
  for(let i=0;i<13;i++)assert.equal(falling(11.12,i).u,1)
  for(const [w,h] of formats)for(const t of [8.84,9.43,11,12.35,13.1]){
    safe(reviewView(w,h,t),[243,228])
    safe(reviewView(w,h,t),[485,402])
  }
})

import {chase,centers,radius as watch,prototypesView} from '../src/november/workshop/prototypes.ts'
import {angle,dialLight,direction,pivot,radius as dialRadius,timeView,tip} from '../src/november/workshop/fermat.ts'
import {elapsed} from '../src/november/workshop/timing.ts'

test('Each prototype receives its own cue, and the pet runs behind the hand on the LCD',()=>{
  for(const [w,h] of formats)for(const [i,t] of hits.boot.entries())safe(prototypesView(w,h,t),centers[i])
  for(let i=0;i<121;i++){
    const t=16.5+i/60
    const {point:[x,y],tip}=chase(t)
    assert.ok(Math.hypot(x,y)+18<watch)
    assert.ok(Math.hypot(40*Math.cos(tip)-x,40*Math.sin(tip)-y)>18)
  }
})

test('The LCD and day dial meet at the same pixel and effective radius in every cut',()=>{
  for(const [w,h] of formats){
    const a=prototypesView(w,h,19),b=timeView(w,h,19)
    const x=at(a,...centers[2]),y=at(b,...pivot)
    assert.ok(Math.hypot(x[0]-y[0],x[1]-y[1])<1e-5)
    assert.ok(Math.abs(watch/a.width-dialRadius/b.width)<1e-8)
  }
})

test('The second clock uses the original day scale and leaves the September hand in place',()=>{
  assert.deepEqual(elapsed(19),{september:0,november:0})
  assert.deepEqual(elapsed(23.3),{september:264,november:0})
  for(let i=0;i<=11;i++)assert.ok(Math.abs(elapsed(20+i*.3).september-i*24)<1e-9)
  for(let i=0;i<=360;i++)assert.equal(direction(23.3+i/60,false),angle(11*24))
  assert.deepEqual(elapsed(26.7),{september:264,november:30})
  assert.ok(Math.abs(direction(28,true)-Math.PI*1.25/6)<1e-10)
  assert.equal(dialLight(29),1)
  assert.equal(dialLight(29.25),0)
  for(const [w,h] of formats){
    for(const t of [23.31,25,26.7,27.7,28.87]){
      const f=timeView(w,h,t)
      safe(f,[pivot[0]-106,pivot[1]+104])
      safe(f,[pivot[0]+108,pivot[1]+137])
    }
    safe(timeView(w,h,30),tip(30))
  }
})

import {autograph,button,parisView,approach} from '../src/november/workshop/pledge.ts'
import {capTop,fingertip} from '../src/november/workshop/stop.ts'

test('The Paris pen writes on the cue and the finger never presses the switch',()=>{
  assert.equal(autograph(30.67).progress,0)
  assert.equal(autograph(32.01).progress,1)
  for(let i=0;i<=78;i++){
    const t=30.7+i/60
    const nib=autograph(t)
    assert.ok(nib.contact)
    for(const [w,h] of formats)safe(parisView(w,h,t),[nib.x,nib.y])
  }
  for(let i=0;i<=206;i++){
    const t=32.56+i/60
    const [x,y]=fingertip(approach(t),t)
    assert.ok(y+16<capTop)
    if(t>32.56&&t<33.93){
      const [prevX,prevY]=fingertip(approach(t-1/60),t-1/60)
      assert.ok(Math.hypot(x-prevX,y-prevY)<6.5,'no jump while the hand reaches in')
    }
    if(t>=33.93){
      assert.ok(Math.abs(x)<3,'the index pad should settle over the centre of the cap')
      assert.ok(capTop-(y+5)>16&&capTop-(y+5)<23,'hold a visible gap below the pad')
      for(const [w,h] of formats){
        safe(parisView(w,h,t),[button[0]+x*.927,button[1]+y*.927])
        safe(parisView(w,h,t),button)
      }
    }
  }
})

import {shoulder,upper,lower,practice,labView,readings} from '../src/november/workshop/laboratory.ts'

test('The test rig shows measured rates only for zero, one and five demonstrations',()=>{
  for(let i=0;i<=720;i++){
    const t=36+i/120,n=practice(t).n
    const shown=readings(t,n).filter(([,,a])=>a>0)
    const rates=shown.filter(([,value])=>value).map(([title,value])=>[title,value])
    const expected=[['0 demos','40%']]
    if(t>hits.examples[0])expected.push(['1 demo','71%'])
    if(n===5)expected.push(['5 demos','95%'])
    assert.deepEqual(rates,expected)
    if(t>hits.examples[1]&&n<5)assert.equal(shown.at(-1)[0],n+' of 5 demos')
  }
})

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
test('All five grasps keep both jaws against the lifted piece with fixed arm lengths',()=>{
  for(let i=0;i<=720;i++){
    const t=36+i/120,p=practice(t)
    assert.ok(Math.abs(distance(shoulder,p.bend)-upper)<1e-8)
    assert.ok(Math.abs(distance(p.bend,p.wrist)-lower)<1e-8)
    if(p.lift>0){
      assert.equal(p.gap,48)
      assert.equal(p.clearance,0)
      assert.equal(p.x,p.wrist[0])
      assert.ok(Math.abs(p.y-p.wrist[1]-129)<1e-10)
    }
  }
  for(const [i,t] of hits.examples.entries()){
    assert.equal(practice(t).n,i+1)
    assert.equal(practice(t).gap,48)
    assert.ok(practice(t+.2).lift>30)
    for(const [w,h] of formats){
      safe(labView(w,h,t),[320,343])
      safe(labView(w,h,t),[489,470])
    }
  }
  assert.equal(practice(42).gap,48)
})

import {arm,forearm,packing,plantView,release} from '../src/november/workshop/conveyor.ts'

test('Apollo matches the grasp, carries the bracket at belt speed and releases above the open pocket',()=>{
  for(const [w,h] of formats){
    const start=at(plantView(w,h,42),536,421)
    const end=at(labView(w,h,42),616,482)
    assert.ok(distance(start,end)<1e-9)
    const tray=packing(hits.landing).tray
    for(const x of [tray-169,tray+169])safe(plantView(w,h,hits.landing),[x,475])
  }
  for(let i=0;i<=600;i++){
    const t=42+i/120,p=packing(t)
    assert.ok(Math.abs(distance(p.shoulder,p.bend)-arm)<1e-8)
    assert.ok(Math.abs(distance(p.wrist,p.bend)-forearm)<1e-8)
    if(t<=release){
      assert.equal(p.x,p.wrist[0])
      assert.equal(p.gap,48)
      assert.ok(Math.abs(p.y-p.wrist[1]-111)<1e-9)
    }
    // Clear both occupied slots by more than the height of their flanges.
    for(const filled of [p.tray-111,p.tray])if(Math.abs(p.x-filled)<97)assert.ok(p.lift>68)
    if(t>=release)assert.ok(Math.abs(p.x-p.seat)<1e-9)
    if(t<hits.landing)assert.ok(p.lift>0)
    else assert.ok(p.lift>=0&&p.lift<3)
  }
  const apex=packing(release).lift
  assert.equal(packing(hits.landing).lift,0)
  assert.ok(Math.abs(packing((release+hits.landing)/2).lift-.75*apex)<1e-8)
})

import {bookView,desk,opening,paperwork,takeoff} from '../src/november/workshop/brief.ts'

test('The tray and review board share a boundary and the fold has a fixed hinge',()=>{
  for(const [w,h] of formats){
    const inlay=plantView(w,h,47),board=bookView(w,h,47)
    for(const x of [-182,182])for(const y of [-108,108]){
      assert.ok(distance(at(inlay,packing(47).tray+x,475+y),at(board,desk[0]+x*1.25,desk[1]+y*1.25))<1e-9)
    }
    for(const t of [48.25,49,50.6,51.76,52.9]){
      const frame=bookView(w,h,t)
      safe(frame,[desk[0]-208,desk[1]-106])
      safe(frame,[desk[0]+208,desk[1]+106])
    }
  }
  for(const [i,x] of [-142,0,142].entries()){
    const leaf=paperwork(48.25,i)
    assert.equal(leaf.x,x)
    assert.equal(leaf.y,0)
  }
  for(let i=0;i<=150;i++){
    const {tilt,height}=opening(51.7+i/120)
    assert.ok(Math.abs(Math.hypot(tilt*134,height)-134)<1e-9)
  }
  assert.equal(opening(hits.fold).tilt,-1)
  assert.ok(distance(takeoff(54),[0,-14])<1e-10)
})

import {launch} from '../src/november/workshop/brief.ts'
import {cell,chartView,destination,flight,lights,origin,previous,suggestion,touch} from '../src/november/workshop/routes.ts'

test('The printed plane lifts into the chart and takes the route only after the controller accepts',()=>{
  for(const [w,h] of formats){
    const left=bookView(w,h,54),right=chartView(w,h,54)
    assert.ok(distance(at(left,...launch),at(right,...origin))<1e-9)
    assert.ok(Math.abs(left.width-right.width)<1e-9)
    for(const t of [55.73,56.88,58.4]){
      safe(chartView(w,h,t),[373,450])
      safe(chartView(w,h,t),[850,511])
    }
    const target=at(chartView(w,h,60),...destination)
    const expected=w/h<1.12?[w*.5,h*.61]:[w*.685,h*.48]
    assert.ok(distance(target,expected)<1e-8)
  }
  assert.equal(touch(hits.accept).press,1)
  assert.equal(touch(hits.accept).a,1)
  assert.deepEqual(flight(hits.flyby).pos,destination)
  let prior=0
  for(let i=0;i<=660;i++){
    const t=54+i/120,p=flight(t)
    if(t<hits.accept){
      assert.equal(p.k,0)
      assert.equal(p.approved,false)
    }else{
      assert.equal(p.approved,true)
      assert.ok(p.k>=prior)
      assert.ok(distance(suggestion(p.k),p.pos)<1e-8)
      prior=p.k
    }
  }
})
test('The street lights on the Washington map stay on land',()=>{
  // The guide for the painting shares the shot’s coordinates. Its first
  // filled path is the Chesapeake Bay.
  const guide=readFileSync('art/november/workshop/washington.svg','utf8')
  const bay=guide.match(/fill="#1c4e70"[^>]*><path d="M([^Z]+)Z/)[1].split('L').map(p=>p.split(' ').map(Number))
  const wet=([x,y])=>bay.reduce((inside,[a,b],i)=>{
    const [p,q]=bay.at(i-1)
    return (b>y)!==(q>y)&&x<(p-a)*(y-b)/(q-b)+a?!inside:inside
  },false)
  assert.ok(wet([950,300])&&!wet(destination))
  assert.deepEqual(lights.filter(wet),[])
  assert.ok(lights.every(([x])=>x>690))
})

test('Both drawn routes stay outside the moving storm contour',()=>{
  // Undo the skew, aspect and tilt used for the rain cell. The outer
  // envelope includes the maximum extent of all three contour harmonics.
  const c=Math.cos(.214),s=Math.sin(.214)
  for(let i=0;i<=275;i++){
    const [cx,cy]=cell(54.84+i/60)
    for(const curve of [previous,suggestion])for(let j=0;j<=128;j++){
      const [x,y]=curve(j/128)
      const v=((x-cx)*s+(y-cy)*c)/.726
      const u=(x-cx)*c-(y-cy)*s+.099*v
      assert.ok(Math.hypot(u,v)>107*(1+.09+.07+.043))
    }
  }
})

import {tagLight} from '../src/november/workshop/prototypes.ts'

test('All prototype nameplates fit together through the hold and fade before the LCD zoom',()=>{
  const bounds=[[[305,275],[461,304]],[[571,261],[694,302]],[[587,487],[697,516]]]
  const sizes=[...formats,[320,568],[844,390],[430,932],[1024,920],[1024,908]]
  for(let i=0;i<=300;i++){
    const t=14+i/60
    if(t>=14.17&&t<=17.55)assert.equal(tagLight(t),1)
    if(t>=17.74)assert.equal(tagLight(t),0)
    if(!tagLight(t))continue
    for(const [w,h] of sizes){
      const f=prototypesView(w,h,t)
      for(const [a,b] of bounds){safe(f,a);safe(f,b)}
    }
  }
})

import {attention} from '../src/november/workshop/listener.ts'

test('Skunky reacts on three replies and breathes between two blinks, with the face in frame',()=>{
  for(const [i,t] of hits.speaker.entries()){
    assert.ok(attention(t).light>.93)
    assert.equal(attention(t).blink,0)
    assert.ok(Math.abs(attention(t+.16).listen-[1,-.95,.75][i])<.01)
    for(const [w,h] of formats){
      const f=benchView(w,h,t)
      safe(f,[657,199])
      safe(f,[847,403])
      safe(f,[379,496])
    }
  }
  assert.equal(attention(2.89).blink,1)
  assert.equal(attention(4.24).blink,1)
  assert.ok(attention(1.36).breath<-.9&&attention(2.49).breath>.9)
})

import {access} from 'node:fs/promises'
import {assets,shots,exposure} from '../src/november/workshop/index.ts'
import {shots as november,still} from '../src/november/timing.ts'

test('Cold seeks have both sides of each dissolve and exactly one exposure on reduced-motion holds',async()=>{
  const known=new Set()
  for(const [folder,keys] of Object.entries(assets))for(const key of keys){
    assert.ok(!known.has(key),key)
    for(const ext of ['webp','avif'])await access('public/'+folder+'/'+key+'.'+ext)
    known.add(key)
  }
  const starts=november.filter(s=>s.start<60).map(s=>s.start)
  assert.deepEqual(starts,Object.keys(shots).map(Number))
  assert.deepEqual(new Set(Object.values(shots).flat()),known)
  const active=[['winter-bench','people-maker'],['relay-bench'],['diode-mat'],['folio'],
    ['paris-call'],['test-cell'],['auto-line','people-apollo'],['drafting-table'],['airspace']]
  for(const [i,t] of starts.entries()){
    const until=starts[i+1]??60
    assert.deepEqual(exposure(still(t)),{i,next:0})
    assert.equal(still(t),still(until-.001))
    const seen=new Set()
    for(let f=0;f<(until-t)*120;f++){
      const time=t+f/120
      const p=exposure(time)
      for(const k of active[p.i])seen.add(k)
      if(p.next>0)for(const k of active[p.i+1])seen.add(k)
      if(time<.893)for(const k of ['sky-fjord','sky-catcher'])seen.add(k)
    }
    assert.deepEqual(new Set(shots[t]),seen)
  }
})

import {phosphor} from '../src/november/workshop/stage.ts'
import {center as monitor,dial as knob,dialRadius as knobRadius} from '../src/november/workshop/review.ts'
import {speakerRadius} from '../src/november/workshop/prototypes.ts'

test('The copper glint meets the monitor and its brass dial registers with the first prototype',()=>{
  for(const [w,h] of formats){
    for(const t of [7.451,7.5,7.589]){
      const a=benchView(w,h,t),b=reviewView(w,h,t)
      const point=pose(t).world(trace(smooth(...hits.trace,t)))
      assert.ok(distance(at(a,...point),at(b,...monitor))<1e-8)
      assert.ok(Math.abs(phosphor.trace/a.width-phosphor.screen/b.width)<1e-8)
    }
    const a=reviewView(w,h,14),b=prototypesView(w,h,14)
    assert.ok(distance(at(a,...knob),at(b,...centers[0]))<1e-8)
    assert.ok(Math.abs(knobRadius/a.width-speakerRadius/b.width)<1e-8)
  }
})

test('Printed labels keep a margin throughout each reading interval, including the orientation breakpoint',()=>{
  // The opposite corners of the lettering after each prop's tilt and perspective.
  const spans=[
    [19,29.25,timeView,[[pivot[0]-84,pivot[1]-92],[pivot[0]+84,pivot[1]+92]]],
    [19.53,28.84,timeView,[[574,214],[814,298]]],
    [31.075,34.306,parisView,[[380,394],[592,454]]],
    [32.36,36,parisView,[[675,574],[765,601]]],
    [36.6,41.42,labView,[[310,320],[496,478]]],
    [48.25,52.9,bookView,[[desk[0]-201,desk[1]-89],[desk[0]+201,desk[1]+89]]],
    [55.73,58.4,chartView,[[373,450],[850,511]]]
  ]
  for(const [w,h] of [...formats,[640,572],[640,568]]){
    for(const [start,end,view,points] of spans){
      for(let i=0;i<=Math.ceil((end-start)*60);i++){
        const t=Math.min(start+i/60,end),f=view(w,h,t)
        for(const point of points){
          const [x,y]=at(f,...point)
          assert.ok(Math.min(x/w,y/h,1-x/w,1-y/h)>.02,w+'×'+h+' at '+t+'s')
        }
      }
    }
  }
})
