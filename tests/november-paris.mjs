import test from 'node:test'
import assert from 'node:assert/strict'
import {autograph,parisView} from '../src/november/workshop/pledge.ts'
import {penShadow,shaft} from '../src/november/workshop/pen.ts'
import {hits} from '../src/november/workshop/timing.ts'

test('The barrel trails to the lower right and ink and shadow meet the point on the writing cue',()=>{
  let previous=0
  for(let i=0;i<=318;i++){
    const t=30+i/120,p=autograph(t),shadow=penShadow(p)
    assert.ok(p.progress>=previous)
    previous=p.progress
    assert.ok(Math.sin(p.angle)>.86 && Math.cos(p.angle)<0,'barrel to lower right at '+t)
    if(t>=hits.pen[0]&&t<=hits.pen[1]){
      assert.equal(p.lift,0)
      assert.deepEqual([p.x,p.y],p.tip)
      assert.deepEqual([shadow.x,shadow.y],p.tip)
    }else{
      assert.ok(p.lift>0)
      assert.ok(shadow.x>p.x&&shadow.y>p.y)
      assert.equal(p.progress,t<hits.pen[0]?0:1)
    }
  }
})

test('The signing pen exits through the frame edge before the wide reveal',()=>{
  for(const [w,h] of [[390,844],[800,800],[640,572],[640,568],[1280,720],[1720,720],[2560,720]]){
    let gone=false
    for(let i=0;i<=60;i++){
      const t=30+i/24,{x,y,angle}=autograph(t),f=parisView(w,h,t)
      const right=f.left+f.width,bottom=f.top+f.width*h/w
      const length=Math.min((right-x)/Math.sin(angle),(bottom-y)/-Math.cos(angle))
      assert.ok(length<shaft-12,w+'x'+h+' shows the whole pen at '+t)
      if(gone)assert.ok(length<0,'nib reappeared during the pullback')
      if(length<0)gone=true
      if(t>32.32)assert.ok(gone)
    }
  }
})
