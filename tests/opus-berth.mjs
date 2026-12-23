import test from 'node:test'
import assert from 'node:assert/strict'
import {berth,ride,nose,face,railAt,unit,leaves,over,tail} from '../src/opus/berth.ts'
import {coding,crossing,zoom} from '../src/december/schedule.ts'
import {focus} from '../src/november/finale/stage.ts'
import {beat,duration} from '../src/opus/cues.ts'

const shapes=[16/9,1.5,4/3,1.15,1,9/16,9/20]
const near=(a,b,e,what)=>assert.ok(Math.abs(a-b)<e,(what??'')+' '+a+' '+b)
// Where the last camera sees a point, in 1080ths of the frame's height.
const seen=(b,x,y,z)=>[b.w/2+(x-b.eye[0])*b.f/(b.eye[2]-z),b.h/2-(y-b.eye[1])*b.f/(b.eye[2]-z)]

test('The paper train is exactly where the painted one is drawn, and keeps its pace',()=>{
  near(over*beat,duration,1e-9)
  for(const shape of shapes){
    const b=berth(shape),{x,y,k}=focus(b.w,b.h),K=k*zoom(0)
    for(let t=-.55;t<=tail;t+=1/60){
      const [px,py]=seen(b,ride(over+t/beat)+nose,.1,face)
      near(px,x+K*crossing(t),.02,shape+' '+t)
      near(py,y+K*coding.y,.02,shape)
    }
    // One unit of the painting covers one unit of the model.
    const [l]=seen(b,0,0,face),[r]=seen(b,unit,0,face)
    near(r-l,K*coding.scale,1e-6)
  }
})
test('Any card can carry its own piece of the painting without moving it',()=>{
  for(const shape of shapes){
    const b=berth(shape)
    for(const z of [railAt-.86,railAt-.6,face,face+7])for(const [X,Y] of [[0,0],[b.w,b.h],[b.w*.4,b.rail]]){
      const [x,y]=b.at(X,Y,z),[px,py]=seen(b,x,y,z)
      near(px,X,1e-6);near(py,Y,1e-6)
    }
  }
})
test('It leaves from a standstill and never jerks',()=>{
  assert.equal(ride(leaves),ride(leaves-1))
  let last=0
  const step=1/150
  for(let b=leaves;b<over+tail/beat;b+=step){
    const v=(ride(b+step)-ride(b))/step
    assert.ok(v>=last-1e-6)
    assert.ok(v-last<.02,b)
    last=v
  }
})
test('The station’s camera holds still until the pictures have changed over',()=>{
  near(zoom(tail)-zoom(0),0,1e-6)
  let last=zoom(0)
  for(let t=0;t<14;t+=1/60){assert.ok(Math.abs(zoom(t)-last)<4e-4,t);last=zoom(t)}
})
