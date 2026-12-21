import assert from 'node:assert/strict'
import test from 'node:test'
import {axisPoint,lampPoint,linkHits,packagePose,pairedLight} from '../src/november/finale/link.ts'
import {den} from '../src/november/finale/den.ts'
import {focus} from '../src/november/finale/stage.ts'

const sizes=[[320,780],[360,840],[768,1024],[840,1008],[900,900],[1008,900],
             [1024,768],[1280,720],[1920,1080],[2432,880]]
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)

test('The cutaway begins at the spindle, then tips toward the viewer without crossing the lights',()=>{
  const start=packagePose(0)
  near(start.x,-52)
  near(start.y,-54)
  near(start.size*100,278)
  assert.ok(start.tilt<.02)
  for(let frame=0;frame<=450;frame++){
    const t=frame/60
    const {x,y,tilt,lift,size}=packagePose(t)
    assert.ok(lift>=0&&lift<=1)
    assert.ok(Math.abs(x)+100*size<400)
    const top=y-size*((28+68*lift)*Math.sin(tilt)+101*Math.cos(tilt))
    assert.ok(top>-400)
    if(t>=linkHits.arrive){
      const bottom=y+size*((39+66*lift)*Math.sin(tilt)+100*Math.cos(tilt))
      assert.ok(bottom<-35)
    }
  }
})

test('Two independent axes respond on three beats and return to center inside their travel limits',()=>{
  const {arrive,gestures,pair}=linkHits
  for(const side of [-1,1]){
    assert.deepEqual(axisPoint(side,arrive),[0,0])
    assert.deepEqual(axisPoint(side,pair[0]),[0,0])
    const gesture=gestures.map(t=>axisPoint(side,t))
    assert.deepEqual(gesture.map(([x])=>Math.sign(x)),[-side,side,-side])
    for(const [x,y] of gesture)assert.ok(Math.abs(x)>55&&Math.abs(y)>15)
    for(let frame=110;frame<=420;frame++){
      const t=frame/60
      const [x,y]=axisPoint(side,t)
      const [prevX,prevY]=axisPoint(side,t-1/60)
      assert.ok(Math.hypot(x,y)+32<146)
      assert.ok(Math.hypot(x-prevX,y-prevY)<6)
    }
  }
})

test('Twelve distinct inputs light left to right at 150 bpm, on screen in each orientation',()=>{
  const {lamps,pair,arrive}=linkHits
  assert.equal(lamps.length,12)
  for(const [i,at] of lamps.entries()){
    near(at-(lamps[i-1]??arrive),.4)
    const [x,y]=lampPoint(i)
    if(i)assert.ok(x>lampPoint(i-1)[0]+40)
    for(const [w,h] of sizes){
      const f=focus(w,h)
      assert.ok(f.x+(x-20)*f.k>0&&f.x+(x+20)*f.k<w)
      assert.ok(f.y+(y+20)*f.k<h*.92)
    }
  }
  near(pair[0]-lamps.at(-1),.4)
  near(pair[1]-pair[0],.4)
})

// Observe the oval actually painted by each switch. Its ancestry in the
// chair and camera is translation and scale only. The other strokes and
// the course on the TV can be ignored.
function switchObserver(t){
  const previous={Path2D:globalThis.Path2D,document:globalThis.document}
  t.after(()=>{
    for(const [key,value] of Object.entries(previous)){
      if(value===undefined)delete globalThis[key]
      else globalThis[key]=value
    }
  })
  globalThis.Path2D=class{
    moveTo(){} lineTo(){} closePath(){} roundRect(){}
    ellipse(...args){this.oval=args}
  }
  const noop=()=>{},gradient=()=>({addColorStop:noop})
  const stack=[],marks=[]
  let dx=0,dy=0,sx=1,sy=1
  const c=new Proxy({
    globalAlpha:1,canvas:{},createLinearGradient:gradient,createRadialGradient:gradient,
    translate(x,y){dx+=sx*x;dy+=sy*y},
    scale(x,y){sx*=x;sy*=y},
    save(){stack.push([dx,dy,sx,sy,this.globalAlpha])},
    restore(){[dx,dy,sx,sy,this.globalAlpha]=stack.pop()},
    fill(path){
      if(!path?.oval)return
      const [x,y,rx,ry]=path.oval
      if(rx===10&&ry===15)marks.push({x:dx+x*sx,y:dy+y*sy,rx:Math.abs(rx*sx),ry:Math.abs(ry*sy),ink:this.fillStyle})
    }
  },{get:(o,key)=>o[key]??noop})
  globalThis.document={createElement:()=>({getContext:()=>c})}
  return (w,h,stage)=>{
    marks.length=0
    den(c,w,h,stage,{gamer:{}})
    assert.equal(stack.length,0)
    assert.deepEqual(marks.map(m=>m.ink),['#ffc453','#73f5dc'])
    return marks
  }
}

test('Both lights stay on the moving headrest through the dissolve on phones, tablets and wide screens',t=>{
  const painted=switchObserver(t)
  for(const [w,h] of sizes){
    for(const time of [7.5,7.66,7.83,8,8.2,8.38,8.5]){
      const marks=painted(w,h,313.6+time-8)
      for(const [i,side] of [-1,1].entries()){
        const lamp=pairedLight(w,h,time,side)
        for(const key of ['x','y','rx','ry'])near(lamp[key],marks[i][key])
        // Include the whole black housing, even on a very tall phone.
        assert.ok(lamp.x>2.4*lamp.rx&&lamp.x+2.4*lamp.rx<w)
        assert.ok(lamp.y>5*lamp.ry&&lamp.y+5*lamp.ry<h)
      }
    }
    const a=pairedLight(w,h,7.5,1),b=pairedLight(w,h,8.5,1)
    assert.ok(a.x>b.x&&a.y<b.y&&a.rx>b.rx)
  }
})
