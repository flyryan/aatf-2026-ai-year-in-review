import test from 'node:test'
import assert from 'node:assert/strict'
import {boxFrame} from '../src/february/lid.ts'
import {cols,rows,socket} from '../src/february/mosaic.ts'
import {desk,change} from '../src/march/relay.ts'
import {glass} from '../src/march/tube.ts'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)

test('the box and CRT share the same hub position and lit sail radius, then the camera only pulls back',()=>{
  for(const [w,h] of [[390,844],[854,393],[820,1024],[1080,1080],[1440,900],[2560,1080]]){
    const box=boxFrame(w,h,change-113,false,true),first=desk(w,h,change-131,false)
    const [x,y]=socket(.5,.5),[px,py]=socket(.5+2/cols,.5-4/rows)
    const [u,v]=glass(0,0),[a,b]=glass(50,-100)
    near((358+.731*x-box.left)/box.vw,(284+.48*(503+u)-first.left)/first.width)
    near((2+.725*y-box.top)/box.vw,(132+.48*(369+v)-first.top)/first.width)
    near(Math.hypot((px-x)*.731,(py-y)*.725)/box.vw,.48*Math.hypot(a-u,b-v)/first.width)
    let previous=first.width
    for(let frame=1;frame<600;frame++){
      const next=desk(w,h,change-131+frame/60,false).width
      assert.ok(next>=previous-1e-8)
      previous=next
    }
  }
})
test('the four edges of the raster bow outward and the rows never fold over',()=>{
  for(const sign of [-1,1]){
    assert.ok(sign*glass(sign*162,0)[0]>sign*glass(sign*162,135)[0])
    assert.ok(sign*glass(0,sign*136)[1]>sign*glass(152,sign*136)[1])
  }
  for(let x=-163;x<163;x+=5)for(let y=-138;y<138;y+=5){
    const [a,b]=glass(x,y)
    assert.ok(glass(x+1,y)[0]>a&&glass(x,y+1)[1]>b)
  }
})
