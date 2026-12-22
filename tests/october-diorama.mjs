import {test} from 'node:test'
import assert from 'node:assert/strict'
import {toss,people,agreement,baseline,observed,reading} from '../src/october/diorama.ts'
import {reveal} from '../src/july/frame.ts'
import {ease} from '../src/overture/paint.ts'
import {at,ids,overlap,stageTime} from '../src/october/timing.ts'

test('the first fraction of a pixel over the dial cannot expose the entire next shot',()=>{
  const i=ids.indexOf('carbon'),half=overlap[i]
  const t=at.carbon-half,mask=[],draw=[]
  const layer={
    canvas:{},save(){},restore(){},fillRect(){},
    createRadialGradient(x,y,r,x2,y2,R){
      mask.push([r,R])
      return {addColorStop(){}}
    }
  }
  for(const [width,height] of [[1080,1920],[1920,1080],[390,844]]){
    // The opening point of light is painted straight onto the picture.
    const lights=[]
    const c={canvas:{width,height},drawImage(image){draw.push(image)},save(){},restore(){},
      translate(){},scale(){},fillRect(){},beginPath(){},arc(){},ellipse(){},fill(){},
      createRadialGradient(){lights.push(1);return {addColorStop(){}}}}
    const show=time=>reveal(c,layer,...reading(width,height,stageTime(i-1,time)),ease(t,t+2*half,time)**1.42,.142)
    mask.length=draw.length=0
    show(Math.ceil(60*t)/60)
    assert.equal(mask.length,0)
    assert.equal(draw.length,0)
    assert.equal(lights.length,0)
    show(t+.25)
    assert.equal(mask.length,1)
    assert.equal(lights.length,1)
    assert.ok(mask[0][1]>1&&mask[0][1]<width/3)
    assert.deepEqual(draw,[layer.canvas])
    show(t+2*half)
    assert.deepEqual(draw,[layer.canvas,layer.canvas])
    assert.equal(mask.length,1)
    assert.equal(lights.length,1)
  }
})

test('the coin always clears the question and settles dollar-side up at the recorded contact',()=>{
  for(let t=180.8;t<182.4;t+=1/120){
    const {y,r}=toss(t)
    assert.ok(y-r>185)
  }
  const up=toss(182.45)
  assert.ok(up.cos>0)
  assert.equal(up.rise,0)
  assert.ok(Math.abs(up.y-toss(187.5).y)<.1)
  assert.equal(up.x,toss(187.5).x)
})
test('five mechanical banks of ten mark the analyst count, separately from the four choices',()=>{
  assert.equal(new Set(people.map(p=>p.x+','+p.y)).size,50)
  assert.deepEqual([...new Set(people.map(p=>p.stop))],[183.13,183.79,184.47,185.14,185.89])
})
test('the dial compares choices with chance without recounting people',()=>{
  assert.equal(agreement(186.16),0)
  assert.equal(baseline,.5)
  assert.equal(observed,.86)
  let last=0
  for(let t=187;t<192.87;t+=.01){
    const v=agreement(t)
    assert.ok(v>=last&&v<=observed)
    last=v
    for(const [w,h] of [[1280,720],[970,920],[390,844]]){
      const [x,y]=reading(w,h,t)
      assert.ok(x>w*.1&&x<w*.97&&y>h*.13&&y<h*.83)
    }
  }
  assert.equal(agreement(189.48),observed)
  assert.ok(agreement(188.63)>baseline)
})
