import assert from 'node:assert/strict'
import test from 'node:test'
import {existsSync} from 'node:fs'
import {position,contact} from '../src/windmill/film.ts'
import {sequence} from '../src/windmill/replay.ts'
import {bells,crossing,marbleLens,tower} from '../src/windmill/geometry.ts'
import {MILL,legal} from '../src/windmill/puzzle.ts'
import {at,view} from '../src/august/stage.ts'
import {hit} from '../src/november/crossing/timing.ts'
import {bearing,finalView,lensOfGlass,sailPhase,vane} from '../src/november/crossing/mill.ts'
import {glintPoint,groove,jaw,plateMotion,hoistSpan} from '../src/november/crossing/office.ts'
import {tilePose,tiles,rackView,incomingGlint,lidAngle} from '../src/november/crossing/elements.ts'
import {packageView,wave,clockTime,outputPad,conductors} from '../src/november/crossing/silicon.ts'
import {bell,hammer,printer,reflection,ticket} from '../src/november/crossing/exchange.ts'
import {glint,pressHeight,throughGlass} from '../src/november/crossing/filing.ts'
import {stateOfGas} from '../src/november/crossing/cosmos.ts'
import {assets,shots} from '../src/november/crossing/assets.ts'

const sizes=[[390,844],[430,932],[768,1024],[800,800],[1000,895],[1008,900],[1440,900],[1920,1080],[2560,1000]]
const near=(a,b,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)
const inShot=(f,point,padding=0)=>{
  const [x,y]=at(f,...point),m=padding*f.w/f.width
  assert.ok(x>=m&&x<=f.w-m&&y>=m&&y<=f.h-m,`${f.w}x${f.h} lost ${point} at ${x}, ${y}`)
}

test('Cold seeks load both sides of a moving cut and borrow only existing plates',()=>{
  const known=new Set()
  for(const [folder,keys] of Object.entries(assets))for(const key of keys){
    assert.ok(!known.has(key),key)
    assert.ok(existsSync(new URL('../public/'+folder+'/'+key+'.webp',import.meta.url)),key)
    known.add(key)
  }
  assert.deepEqual(new Set(Object.values(shots).flat()),known)
  for(const [first,next,keys] of [
    [60,63,['desk','vault','chip','oak']],[63,67,['desk','oak','switchboard']],[67,73,['oak','sidereal']],
    [73,81,['sidereal','board','plaster']],[81,91,['board','plaster','vault']],
    [91,95,['vault','chip']],[95,100,['chip','exchange']]
  ]){
    for(const key of keys)for(const time of [first,next])assert.ok(shots[time].includes(key),time+' '+key)
  }
  for(const key of ['arch','quay','pane'])assert.ok(shots[100].includes(key),key)
  assert.deepEqual(shots[285],['desk','switchboard'])
})

test('November recognizes the exact September position before asking for the only remaining roll',()=>{
  const september=position('september',30)
  assert.equal(sequence.length,24)
  for(const t of [80.1,81,82,83,83.99]){
    const here=position('november',t)
    assert.deepEqual(here.state,september.state)
    assert.equal(here.state.bells,3)
    assert.equal(here.finish,0)
    assert.deepEqual(marbleLens(here),marbleLens(september))
    assert.ok(legal(here.state).includes(MILL))
  }
  for(const [w,h] of sizes){
    const start=finalView(w,h,82)
    assert.deepEqual(start,view(w,h,700,227,872,509,.689,.493,.629))
    for(const point of bells)inShot(start,point,18)
    inShot(start,[tower.x,tower.y])
  }
  assert.equal(contact('november',hit.roll).step,sequence[23])
  assert.equal(hit.roll,84)
  assert.equal(hit.land,85.25)
})

test('The marble stays on the shared curved bridge and stops in the socket',()=>{
  for(let i=0;i<75;i++){
    const t=hit.roll+i/60
    const f=position('november',t)
    assert.equal(f.move,MILL)
    assert.equal(f.finish,0)
    const [x,y]=crossing(f.progress)
    near(marbleLens(f).x,x)
    near(marbleLens(f).y,y-14*.93)
    for(const [w,h] of sizes){
      const lens=lensOfGlass(w,h,t)
      assert.ok(lens.x-lens.r>0&&lens.x+lens.r<w&&lens.y+lens.r<h)
    }
  }
  for(const t of [85.25,90,86,85.4,89.9]){
    const arrived=position('november',t)
    assert.equal(arrived.state.at,MILL)
    assert.deepEqual(legal(arrived.state),[])
    near(arrived.finish,t-hit.land)
    assert.deepEqual(position('november',t,true),position('november',81,true))
  }
})

test('The sails make a complete turn in frame, starting from rest only once the marble arrives',()=>{
  near(sailPhase(-1),sailPhase(0))
  near(sailPhase(.00001),sailPhase(0))
  near(sailPhase(4.704)-sailPhase(0),Math.PI*2,.0015)
  for(let i=0;i<286;i++)for(const [w,h] of sizes){
    const f=finalView(w,h,hit.land+i/60)
    const axis=vane(i/60,0,0)
    inShot(f,axis,65)
    if(w/h<1.12){
      const [,y]=at(f,...axis)
      assert.ok(y-65*w/f.width>h*.3,'The sail should clear the portrait headline')
    }
  }
})

test('The push through the axle ends on the center pin without uncovering a corner',()=>{
  for(const [w,h] of sizes){
    let previous=0
    for(let frame=0;frame<=120;frame++){
      const t=90.31+frame/120*1.01
      const lens=bearing(w,h,t)
      assert.ok(lens.r>=previous)
      previous=lens.r
    }
    const lens=bearing(w,h,91.32)
    const rack=rackView(w,h,91.32)
    near(lens.x,rack.x)
    near(lens.y,rack.y)
    for(const x of [0,w])for(const y of [0,h]){
      assert.ok(Math.hypot(x-rack.x,y-rack.y)<lens.r*155/200)
    }
  }
})

test('Both visits use the same holder and the same two positively held clamps',()=>{
  const open=jaw(0),shut=jaw(1)
  assert.ok(open.gap>shut.gap)
  near(shut.gap,5.2)
  near(shut.y,41)
  for(let f=0;f<=40;f++){
    const p=jaw(f/40)
    near(Math.hypot(p.x,p.y),Math.hypot(open.x,open.y))
    assert.ok(p.gap>=shut.gap)
  }
  assert.equal(plateMotion(hit.unlatch).lift,0)
  assert.equal(plateMotion(hit.unlatch).grip,1)
  for(const [w,h] of sizes){
    const span=hoistSpan(w,h)
    assert.equal(plateMotion(hit.clear,span).lift,span)
    assert.equal(plateMotion(hit.lowerAt,span).lift,span)
    const [gx,gy]=groove(w,h,285)
    assert.ok(gx>w*.44&&gx<w*.8&&gy>h*.418&&gy<h*.74)
    const [x,y]=glintPoint(w,h,hit.glint)
    assert.ok(x>w*.64&&x<w*.935&&y>h*.337&&y<h*.71)
  }
  assert.equal(plateMotion(hit.reseat).lift,0)
  assert.equal(plateMotion(hit.reseat).grip,1)
  const approach=plateMotion(hit.reseat-.001).lift
  const rebound=plateMotion(hit.reseat+.001).lift
  assert.ok(approach>rebound&&rebound>0)
  assert.equal(plateMotion(hit.glint).reach,0)
  near(plateMotion(hit.glint).lift,0)
})

test('The light leaving the aircraft catches the same dial graduation on every frame shape',()=>{
  for(const [w,h] of sizes){
    const p=w/h<1.12
    const [x,y]=incomingGlint(w,h,60)
    near(x,w*(p?.5:.685))
    near(y,h*(p?.61:.48))
    for(let i=0;i<36;i++){
      const [u,v]=incomingGlint(w,h,60+i/24)
      assert.ok(u>w*.19&&u<w*.79&&v>h*.337&&v<h*.78)
      const g=rackView(w,h,60+i/24)
      for(const cx of [-112,112])for(const dx of [-82,82])for(const y of [-191,-30]){
        const x=cx+dx
        const X=g.x+g.k*(x*Math.cos(g.angle)-y*Math.sin(g.angle))
        const Y=g.y+g.k*g.tilt*(x*Math.sin(g.angle)+y*Math.cos(g.angle))
        assert.ok(X>0&&X<w&&Y>0&&Y<h,'Both prior names and numbers should stay visible')
      }
    }
    const raised=rackView(w,h,63.38)
    assert.ok(raised.y+raised.k*raised.tilt*382<0)
  }
})

test('Neon joins the same three Gemini tiles, and its socket matches June’s chip',()=>{
  assert.deepEqual(tiles.map(q=>q.name),['Argon','Carbon','Hydrogen','Neon'])
  assert.equal(lidAngle(94.18),0)
  assert.ok(lidAngle(94.99)>Math.PI/2)
  for(const [w,h] of sizes){
    for(let i=0;i<3;i++)assert.deepEqual(tilePose(62.48,i,w,h),tilePose(92.81,i,w,h))
    for(const [i,t] of [[2,hit.hydrogen],[3,hit.neon]]){
      assert.ok(tilePose(t-.2,i,w,h).lift>0)
      assert.equal(tilePose(t,i,w,h).lift,0)
      assert.equal(tilePose(t+.3,i,w,h).lift,0)
    }
    const f=rackView(w,h,95.28),g=packageView(w,h,95.28)
    for(const key of ['x','y','angle','tilt'])near(f[key],g[key])
    near(202*f.k,1000*g.k)
    assert.equal(f.push,1)
  }
})

test('The copper pulses cross twenty continuous printed traces into the four banks',()=>{
  assert.equal(conductors.length,20)
  const inner=[-182,184,185,-185]
  for(const [n,point] of conductors.entries()){
    const side=Math.floor(n/5),axis=side%2?0:1
    const finish=point(1)
    near(finish[axis],inner[side])
    assert.ok(Math.abs(finish[1-axis])<90)
    let prior=point(0)
    assert.ok(Math.abs(prior[axis])>=298)
    for(let i=1;i<=150;i++){
      const next=point(i/150)
      const d=Math.hypot(next[0]-prior[0],next[1]-prior[1])
      assert.ok(d>0&&d<1.9)
      prior=next
    }
  }
})

test('Each clock period lights exactly one square pulse on the die',()=>{
  for(const row of [0,1]){
    const p=wave(row),base=p[0][1]
    const count=p.reduce((n,[,y],i)=>n+(i&&p[i-1][1]>y?1:0),0)
    assert.equal(count,2-row)
    assert.equal(p.at(-1)[1],base)
    assert.equal(p.at(-1)[0]-p[0][0],95*count)
  }
  assert.equal(clockTime(0,hit.multiplier[0]),.5)
  assert.equal(clockTime(0,hit.multiplier[1]),1)
  assert.equal(clockTime(1,hit.multiplier[1]),0)
  assert.equal(clockTime(1,hit.multiplier[2]),1)
})

test('The output pad meets a real feed roller and one slip clears the register before the bell',()=>{
  const start=hit.ticker
  let advance=0
  for(let i=0;i<=200;i++){
    const t=start-.34+i/60
    const {feed,left,right,y}=ticket(t)
    assert.ok(feed>=advance&&feed<=384)
    near(right-left,feed)
    advance=feed
    if(t<=start+2){
      near(right,574)
      near(y(right),458)
    }else{
      assert.ok(right<574&&y(right)>458)
    }
  }
  for(const [w,h] of sizes){
    for(let t=99.62;t<=99.786;t+=1/60){
      const {x,y}=printer(w,h,t)
      const [u,v]=outputPad(w,h,t)
      near(x,u);near(y,v)
    }
    for(const t of [100.7,101,101.5,101.9]){
      const {frame}=printer(w,h,t)
      const {left,right,y}=ticket(t)
      for(const x of [left+14,right-14])inShot(frame,[x*1.25,y(x)*1.25])
    }
    const t=hit.bell-.15
    const {frame}=printer(w,h,t)
    const {left,right,y}=ticket(t)
    for(let x=left;x<=right;x+=12){
      const [,v]=at(frame,x*1.25,(y(x)-36)*1.25)
      assert.ok(v>h)
    }
  }
})

test('The image on the river shares the foot, striker and rim of the moving Nasdaq bell',()=>{
  for(const [w,h] of sizes){
    for(let i=0;i<121;i++){
      const t=103.93+i/60,{frame}=printer(w,h,t),{x,y,k}=reflection(w,h,t)
      const [baseX,baseY]=at(frame,400*1.25,380*1.25)
      near(x,baseX)
      near(y,baseY)
      const [striker]=hammer(t)
      for(const dx of [-122,122,striker]){
        const [u]=at(frame,(400+dx)*1.25,366*1.25)
        near(x+k*dx,u)
      }
      assert.ok(x-122*k>0&&x+(striker+14)*k<w,'mirrored striker out of frame')
      assert.ok(y>.65*h&&y<.893*h,'waterline out of frame')
    }
  }
})

test('Each far semicircle is hidden by the casting before the matching near arc crosses the front',t=>{
  const prev={Path2D:globalThis.Path2D,document:globalThis.document}
  t.after(()=>{
    for(const [key,value] of Object.entries(prev)){
      if(value===undefined)delete globalThis[key]
      else globalThis[key]=value
    }
  })
  globalThis.Path2D=class{
    constructor(ink){this.casting=ink?.startsWith('M-122 3')}
    ellipse(){} moveTo(){} quadraticCurveTo(){} roundRect(){}
  }
  const arcs=[[],[]],gradient=()=>({addColorStop(){}})
  let face=0
  const c=new Proxy({
    globalAlpha:1,canvas:{},createLinearGradient:gradient,createRadialGradient:gradient,
    fill(p){if(p?.casting)face++},
    ellipse(...args){arcs[face].push(args)}
  },{get:(obj,key)=>obj[key]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>c})}
  bell(c,hit.bell+.59)
  assert.equal(face,1)
  assert.equal(arcs[0].length,6)
  assert.equal(arcs[1].length,6)
  for(const [i,far] of arcs[0].entries()){
    const near=arcs[1][i]
    assert.deepEqual(far.slice(0,5),near.slice(0,5))
    assert.deepEqual(far.slice(-2),[Math.PI,2*Math.PI])
    assert.deepEqual(near.slice(-2),[0,Math.PI])
  }
})

test('A rigid Nasdaq striker touches the rim once, on the bell cue',()=>{
  const length=Math.hypot(136-159,-60+1)
  for(let frame=-90;frame<86;frame++){
    const [x,y]=hammer(hit.bell+frame/60)
    near(Math.hypot(x-159,y+1),length)
    if(frame===0){
      near(x-14,122)
      near(y,-60)
    }else assert.ok(x-14>122)
  }
})

test('One light crosses the empty groove and the filing rule to the exact July impact',()=>{
  for(const [w,h] of sizes){
    for(const [instant,point] of [[66.815,groove],[hit.fracture,throughGlass]]){
      const [x,y]=glint(w,h,instant)
      const [u,v]=point(w,h,instant)
      near(x,u)
      near(y,v)
    }
    let [x,y]=glint(w,h,65.92)
    for(let f=1;f<=140;f++){
      const [u,v]=glint(w,h,65.92+f/60)
      assert.ok(Math.hypot(x-u,y-v)<Math.min(w,h)*.032)
      x=u;y=v
    }
  }
})

test('A November stamp follows the July fracture, then the gas threshold changes abruptly',()=>{
  assert.equal(hit.stamp,70.5)
  assert.ok(hit.fracture<hit.stamp)
  assert.ok(pressHeight(hit.stamp-.01)>0)
  assert.equal(pressHeight(hit.stamp),0)
  assert.equal(pressHeight(hit.stamp+.05),0)
  assert.ok(pressHeight(hit.stamp+.16)>0)
  for(const [w,h] of sizes){
    const g=stateOfGas(w,h,72.61)
    assert.deepEqual([g.x,g.y],throughGlass(w,h,72.61))
    const hot=stateOfGas(w,h,hit.collapse-.001)
    const dark=stateOfGas(w,h,hit.collapse)
    assert.ok(hot.heat>.99&&!hot.dark)
    assert.ok(dark.dark&&dark.r>Math.min(w,h)*.1)
    for(let i=0;i<45;i++){
      const t=80.37+i/60
      const {x,y,r}=stateOfGas(w,h,t)
      const lens=lensOfGlass(w,h,t)
      near(x,lens.x)
      near(y,lens.y)
      near(r,lens.r)
    }
  }
})
