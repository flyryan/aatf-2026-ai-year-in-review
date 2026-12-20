import {test} from 'node:test'
import assert from 'node:assert/strict'
import {antenna,panels} from '../src/october/sky/craft.ts'
import {arcticFrame,replies} from '../src/october/sky/aurora.ts'
import {blendSky} from '../src/october/sky/voyage.ts'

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
  assert.deepEqual(replies,[206.8,207.62,208.44])
})

test('The signal stays aimed at Svalbard and the opening words clear the headline',()=>{
  for(const [w,h] of [[390,844],[1024,768],[1024,1024],[1280,720],[2560,1080]]){
    for(const t of [...replies,211.1,213]){
      const {f,pose}=arcticFrame(w,h,t)
      const [x,y]=antenna(pose)
      const dx=x-pose.x,dy=y-pose.y
      assert.ok(dx>0&&dy>0)
      assert.ok(Math.abs(dx*(326-y)-dy*(724-x))<1e-8)
      assert.ok((494-f.left)/f.width>(w/h<1.12?.05:.45))
      assert.ok((265-f.top)*w/f.width>h*.37)
      assert.ok((724-f.left)/f.width<.95)
    }
  }
})
