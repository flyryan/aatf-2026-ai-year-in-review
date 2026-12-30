import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {answers,leaves,lit,members,yeas,nays,absent,full,dark,last,hidden,shown,survivor,seeds,columns,rows,blinks,stays,cues} from '../src/december/rollcall.ts'
import {at} from '../src/december/timing.ts'

globalThis.Path2D??=class{moveTo(){}lineTo(){}bezierCurveTo(){}quadraticCurveTo(){}arc(){}ellipse(){}rect(){}roundRect(){}addPath(){}closePath(){}}
globalThis.DOMMatrix??=class{}
// Paper that only knows its size and which pictures were laid on it.
const made=[],drawn=[]
const paper=(width=1,height=1)=>{
  const canvas={width,height}
  const c=new Proxy({canvas,globalAlpha:1},{get:(o,k)=>k in o?o[k]:k==='drawImage'?im=>drawn.push(im):k==='measureText'?()=>({width:9}):
    k==='getTransform'?()=>({a:1,b:0,c:0,d:1,e:0,f:0}):/^create/.test(k)?()=>({addColorStop(){},setTransform(){}}):()=>{}})
  canvas.getContext=()=>c
  canvas.addEventListener=()=>{}
  return canvas
}
globalThis.document??={createElement:()=>{const el=paper();made.push(el);return el},fonts:{check:()=>true}}
const {chamber,quay,look,beacon,vote,wire,unwire}=await import('../src/december/vote.ts')
const {metr,begin,clock,joins,camera,build,strike}=await import('../src/december/metr.ts')
const {develop,clearDisks,everyone,neighbourhood}=await import('../src/december/universe.ts')
const {go,box,rehearse}=await import('../src/december/marbles.ts')
const {stage,focus}=await import('../src/december/stage.ts')
const {face,socket}=await import('../src/december/rollcall.ts')

const end=at.metr-at.vote,lens=[1883,873.5]
const shapes=[[1920,1080],[2129,1198],[1376,970],[970,1322],[390,844],[780,1688],[1080,1920],[1500,1700],[2560,1080]].map(([w,h])=>({...focus(w,h),w,h}))
const near=(a,b,by=.01)=>assert.ok(Math.abs(a-b)<=by,a+' is not '+b)

test('of 432 lamps 331 turn green and 101 stay dark, and nobody votes no',()=>{
  assert.equal(members,432);assert.equal(columns*rows,members);assert.equal(answers.length,members)
  assert.equal(answers.filter(t=>t<=full).length,331);assert.equal(answers.filter(t=>t>1e6).length,101)
  assert.deepEqual([yeas,nays,absent],[331,0,101])
  assert.equal(lit(0),0);assert.equal(lit(full-.01),330);assert.equal(lit(full),331);assert.equal(lit(end),331)
  for(let t=0,n=0;t<end;t+=1/60){const now=lit(t);assert.ok(now>=n);n=now}
})
test('the galaxies and the last light belong to members who voted',()=>{
  assert.equal(seeds.length,everyone.length);assert.equal(everyone.length,neighbourhood.length+1)
  assert.equal(new Set(seeds.map(s=>s.lamp)).size,13)
  for(const {lamp,at} of seeds)assert.equal(answers[lamp],at)
  assert.ok(answers[survivor]<=full)
})
test('all 331 burn together for more than half a second, and one goes out last',()=>{
  assert.ok(dark-full>=.6);assert.ok(Math.min(...leaves)>=dark)
  assert.equal(leaves.indexOf(Math.max(...leaves)),survivor);assert.equal(leaves[survivor],last)
  assert.ok(last<shown&&shown<hidden&&hidden<blinks[0])
})
test('the sounds are the lamps of the picture',()=>{
  const c=cues()
  assert.equal(c.galaxies.length+c.votes.length+c.late.length,331);assert.equal(c.late.length,6)
  assert.equal(c.late.at(-1).t,full);assert.equal(c.out.length,330)
  for(const list of [c.galaxies,c.votes,c.late,c.out])list.forEach((e,i)=>assert.ok(Math.abs(e.x)<=1&&(!i||e.t>=list[i-1].t)))
  assert.ok(c.votes.at(-1).t<c.late[0].t)
})
test('both paintings reach the left and the right edge of the picture',()=>{
  for(const f of shapes){
    for(let t=0;t<hidden;t+=.05){const l=look(f,t);assert.ok(l.x<=.5&&l.x+2180*l.s>=f.w-.5,[f.w,f.h,t].join())}
    for(let t=shown;t<=end;t+=.05){const l=quay(f,t);assert.ok(l.x<=.5&&l.x+2336*l.s>=f.w-.5,[f.w,f.h,t].join())}
  }
})
test('at the cut the glass of the board fills the picture, and later the whole board stands in it',()=>{
  for(const f of shapes){
    const a=look(f,0),b=look(f,full)
    assert.ok(a.x+a.s*face.x<=0&&a.y+a.s*face.y<=0&&a.x+a.s*(face.x+face.w)>=f.w&&a.y+a.s*(face.y+face.h)>=f.h)
    assert.ok(b.x+b.s*face.x>=0&&b.x+b.s*(face.x+face.w)<=f.w&&b.y+b.s*face.y>=0&&b.y+b.s*(face.y+face.h)<=f.h)
  }
})
test('the last lamp of the board becomes the lamp of the crate, in its place and size',()=>{
  for(const f of shapes){
    const l=look(f,last+.1),q=quay(f,last+.1),[u,v]=socket(survivor)
    near(l.x+l.s*u,q.x+q.s*lens[0],1);near(l.y+l.s*v,q.y+q.s*lens[1],1);near(9.1*l.s/(21.5*q.s),1,.02)
  }
})
test('the crate stands whole in the picture when its lamp blinks',()=>{
  for(const f of shapes.slice(0,7))for(const t of blinks){
    const l=quay(f,t+.3)
    assert.ok(l.x+955*l.s>-.03*f.w&&l.x+2095*l.s<f.w*1.03&&l.y+1440*l.s<f.h,[f.w,f.h,t].join())
  }
})
test('the lamp of the crate is dark, blinks twice, and burns on into the next scene',()=>{
  assert.equal(beacon(blinks[0]-.02),0);assert.equal(beacon(stays-.02),0)
  for(const b of blinks){near(beacon(b+.2),1,1e-9);assert.equal(beacon(b+.7),0)}
  for(let t=stays+.05;t<=end;t+=.01)assert.equal(beacon(t),1)
})
test('the lamp of the crate ends exactly where the street has its first light',()=>{
  for(const f of shapes){
    const l=quay(f,end),m=begin(f.w,f.h,f)
    near(l.x+lens[0]*l.s,m.x);near(l.y+lens[1]*l.s,m.y);assert.ok(m.x>0&&m.x<f.w&&m.y>0&&m.y<f.h)
    // And that is the camera of the street.
    const v=camera(f.w,f.h,clock(0),f),{x,z}=box[9]
    near(m.x,v.vx+v.f*x/(z-v.cz),1e-6)
  }
})
test('the street’s clock never runs back, and is the film’s own from the start of the run on',()=>{
  for(let t=0;t<3;t+=1/60){
    const step=clock(t+1/60)-clock(t);assert.ok(step>=0&&step<=1/60+1e-9,t+'')
    if(t>=go)assert.equal(clock(t),t)
  }
  near(clock(go-1e-4),go,1e-3)
})
test('all hundred lights burn before the first one rolls, and none is lit before the first',()=>{
  assert.equal(joins.length,100);assert.equal(joins.indexOf(Math.min(...joins)),9)
  assert.ok(Math.max(...joins)+.2<go)
})
test('nothing is painted in a frame when it was prepared, and all of it is given back',()=>{
  const c=paper(1920,1080).getContext('2d'),art=new Proxy({},{get:(o,k)=>o[k]??={key:k,width:2048,height:1152}})
  rehearse();while(!build(art));for(let i=0;i<200;i++)develop()
  let steps=0;while(!wire(art,-1))steps++
  assert.ok(steps>15&&steps<60,steps+' steps');made.length=0
  for(let t=0;t<end;t+=1/30){vote(stage(c,1920,1080,t,art));wire(art,t)}
  assert.equal(made.length,0)
  unwire();clearDisks();strike()
  // A jump paints what is missing. Once the board isn't seen any more, it isn't painted either.
  vote(stage(c,1920,1080,hidden+.5,art));assert.ok(made.length&&made.every(el=>el.width<1000))
  const small=made.length;vote(stage(c,1920,1080,1,art))
  const board=made.slice(small).find(el=>el.width>1000);assert.ok(board)
  wire(art,hidden);assert.equal(board.width,0)
  unwire();assert.ok(made.filter(el=>el!==board).slice(0,small).every(el=>el.width===0))
  clearDisks()
})
test('the scene needs the universe only until the sky has faded, and the street not at all',()=>{
  const c=paper(1920,1080).getContext('2d'),art=new Proxy({},{get:(o,k)=>o[k]??={key:k,width:2048,height:1152}})
  const uses=(draw,t)=>{drawn.length=0;draw(stage(c,1920,1080,t,art));return drawn.some(im=>im.key==='universe')}
  assert.ok(uses(vote,.5));assert.ok(!uses(vote,1.2))
  for(const t of [0,.5,1.5,2,5,7])assert.ok(!uses(metr,t),t+'')
  unwire();clearDisks();strike()
})
test('what the scene still asks for is there in its last frame, whatever the clock rounds to',()=>{
  // 72 frames after the cut are a hair less than 1.2 s here: the sky is drawn once more.
  assert.ok(at.vote+1.2-at.vote<1.2)
  const text=f=>readFileSync('src/december/'+f,'utf8')
  assert.ok(+text('reel.ts').match(/t<at\.vote\+([\d.]+)\)develop\(\)/)[1]>=1.2+1/60)
  assert.match(text('vote.ts'),/if\(t<1\.2\)\{developed\(\)/)
  assert.ok(+text('media.ts').match(/\[at\.vote,at\.vote\+hidden\+([\d.]+),/)[1]>=1/60)
})
