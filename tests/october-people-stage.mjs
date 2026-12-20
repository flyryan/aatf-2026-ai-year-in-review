import test from 'node:test'
import assert from 'node:assert/strict'
import {camera} from '../src/october/people/stage.ts'

test('October actions reserve the left caption rail or the portrait title and clear the controls',()=>{
  for(const [w,h] of [[320,698],[390,844],[712,1024],[900,900],[1140,1000],[1366,768],[2048,878]]){
    for(const [sw,sh] of [[320,238],[515,292],[260,420]]){
      const {left,top,width}=camera(w,h,651,320,sw,sh)
      const u=(651-sw/2-left)/width,v=(320-sh/2-top)*w/h/width
      const narrow=w/h<1.12
      assert.ok(u>=(narrow?.05:.4799)&&v>=(narrow?.4:.09))
      assert.ok(u+sw/width<=.9501&&v+sh*w/h/width<=.9)
    }
  }
})
