import {test} from 'node:test'
import assert from 'node:assert/strict'
import {charges,scan} from '../src/october/sky/payload.ts'
import {at,end,still,stageAt} from '../src/october/timing.ts'
import captions from '../art/october/captions.json' with {type:'json'}
import {antenna,onCraft,panels,flyby} from '../src/october/sky/craft.ts'
import {arcticFrame,prompt as uplink,replies,transit} from '../src/october/sky/aurora.ts'
import {blendSky} from '../src/october/sky/voyage.ts'
import {liftoff} from '../src/october/sky/ascent.ts'

test('liftoff dissolves the stars and the Earth painting as one exposure',()=>{
  const layers=[],backing=[]
  const target={globalAlpha:1,save(){},restore(){this.globalAlpha=1},
    drawImage(canvas){layers.push([canvas.width,canvas.height,this.globalAlpha])}}
  const original=globalThis.document
  globalThis.document={createElement(){
    const ctx={globalAlpha:1,canvas:{getContext(){return ctx}}}
    return ctx.canvas
  }}
  try{
    for(const [w,h] of [[1280,720],[390,844]]){
      blendSky(target,w,h,.56,frame=>backing.push([frame!==target,frame.globalAlpha]))
    }
    assert.deepEqual(backing,[[true,1],[true,1]])
    assert.deepEqual(layers,[[1280,720,.56],[390,844,.56]])
    blendSky(target,390,844,0,()=>assert.fail('invisible sky'))
    blendSky(target,390,844,1,frame=>assert.equal(frame,target))
  }finally{
    if(original)globalThis.document=original
    else delete globalThis.document
  }
})

test('The rocket comes into view above the hospital roof and never crosses it',()=>{
  for(const [w,h] of [[390,844],[1080,1920],[1024,768],[1920,1080],[2560,1080]]){
    let lead=0
    for(let i=0;i<=200;i++){
      const t=i/100,{x,y,k,ward,homeY,rocketY,tilt}=liftoff(w,h,t)
      // The roof is 124 units above the center of the ward painting.
      const roof=y+k/ward*(homeY-ward*47-ward/1.068*124+1.1*h*tilt-homeY)
      const nozzle=rocketY+48*k
      const flame=rocketY+150*k
      if(flame<0||nozzle>h||roof>h)continue
      lead++
      assert.ok(nozzle<roof,`${w}x${h} at ${t}`)
    }
    assert.ok(lead>0)
    const {up,rocketY,y}=liftoff(w,h,1.62)
    assert.equal(up,1);assert.equal(rocketY,y)
  }
})

function project(panel,[x,y]){
  const {origin:[a,b],dx,dy,xx,xy,yx,yy}=panel
  return [a+dx+xx*(x-a)+xy*(y-b),b+dy+yx*(x-a)+yy*(y-b)]
}
const close=(a,b)=>assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-8)

test('October solar arrays keep both ends of each hinge together during deployment and seeks',()=>{
  for(const side of [0,1])for(let step=0;step<150;step++){
    const t=2.6+step/100
    const wing=panels(t,side)
    assert.equal(wing.length,3)
    for(const [i,p] of wing.entries()){
      assert.ok(p.xx*p.yy-p.xy*p.yx>0)
      for(const point of p.a)close(project(p,point),i===0?point:project(wing[i-1],point))
      if(t>=3.94)for(const point of p.b)close(project(p,point),point)
    }
  }
})

test('The downlink leaves the turning dish and lands in three beats',()=>{
  close(antenna({x:493,y:284,angle:0,scale:1}),[387,353])
  close(antenna({x:73,y:119,angle:Math.PI/2,scale:.5}),[73-34.5,119-53])
  assert.ok(uplink[0]<uplink[1]&&uplink[1]<replies[0]-transit)
  assert.deepEqual(replies.map(t=>+(t-stageAt.aurora).toFixed(1)),[6.4,8,9.6])
  const verse=captions.aurora.poem
  assert.deepEqual(verse,['Blue marble below','Data streams in silent grace','Starlight feeds my core. ✨'])
  const complete=at.aurora+replies[2]-stageAt.aurora+1.21
  assert.ok(end-complete>=5&&still.at(-1)>complete)
})

test('The signal tracks Svalbard from the prompt through the final hold',()=>{
  for(const [w,h] of [[390,844],[1024,768],[1024,1024],[1280,720],[2560,1080]]){
    for(let t=stageAt.aurora;t<=stageAt.aurora+end-at.aurora;t+=.1){
      const {f,pose}=arcticFrame(w,h,t)
      const [x,y]=antenna(pose)
      const dx=x-pose.x,dy=y-pose.y
      assert.ok(dx>0&&dy>0)
      assert.ok(Math.abs(dx*(326-y)-dy*(724-x))<1e-8)
      assert.ok((x-f.left)/f.width>(w/h<1.12?.05:.45))
      assert.ok((y-f.top)*w/f.width>h*(w/h<1.12?.35:.11))
      assert.ok((724-f.left)/f.width<.95)
    }
  }
})

test('The chip stays in the bus and clears the headline while power crosses the board',()=>{
  assert.equal(at.firefly,13)
  assert.ok(scan[0]>3.94&&scan[3]<at.firefly-.72)
  assert.ok(scan[1]<charges[0]&&charges.at(-1)<scan[2])
  assert.ok(still[0]>scan[1]&&still[0]<scan[2])
  for(const [w,h] of [[390,844],[844,390],[1024,768],[1024,1024],[1920,1080],[2560,1080]]){
    let last
    for(let i=0;i<=60*13;i++){
      const t=i/60,p=flyby(w,h,t)
      const point=onCraft(p,499,227)
      if(last)assert.ok(Math.hypot(point[0]-last[0],point[1]-last[1])<.015*w)
      last=point
      if(t<scan[1]||t>scan[2])continue
      const [x,y]=point
      assert.ok(x/w>(w/h<1.12?.42:.6)&&x/w<.78)
      assert.ok(y/h>(w/h<1.12?.5:.39)&&y/h<.73)
    }
  }
})
