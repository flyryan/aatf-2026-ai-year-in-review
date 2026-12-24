import test from 'node:test'
import assert from 'node:assert/strict'
import {width,height} from '../src/october/bindings.ts'
import {leaf,departure,arrival,postcardFrame,desk,delay,folder,lying,onStack,page,plus,table,unit} from '../src/october/leaf.ts'
import {at} from '../src/september/stage.ts'
import {ids,overlap,cuts,stageTime} from '../src/october/timing.ts'

const screens=[[320,780],[390,844],[750,845],[1024,768],[1280,720],[2060,768]]
const same=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' vs '+b)
function world({cam},{x,y,depth}){
  return [(x-cam.cx)*depth/cam.focal,(y-cam.cy)*depth/cam.focal,depth]
}

test('the golden page lies exactly on the papers in the folder and lifts off with an unchanging size',()=>{
  for(const [w,h] of screens){
    const card=leaf(w,h,departure),cam=table(desk(w,h,departure+delay)),[across,down]=lying(folder.turn)
    for(const u of [0,1])for(const v of [0,1]){
      const [x,y,z]=plus(onStack(1),[across,(u-.5)*page.width*unit],[down,(v-.5)*page.height*unit])
      const p=card.at(u,v)
      same(p.x,cam.cx+cam.focal*x/z);same(p.y,cam.cy+cam.focal*y/z)
    }
    for(let t=departure;t<=arrival;t+=.031){
      const c=leaf(w,h,t),q=c.at
      let length=0,last=world(c,q(0,0))
      for(let n=1;n<=128;n++){
        const b=world(c,q(n/128,0))
        length+=Math.hypot(...b.map((x,i)=>x-last[i]))
        assert.ok(b[2]>0)
        last=b
      }
      assert.ok(Math.abs(width*.918-length)<.001)
    }
  }
})
test('the page tips up towards us and never shows its back before it turns',()=>{
  for(const [w,h] of screens)for(let t=departure;t<171.9;t+=.02){
    const {at}=leaf(w,h,t),top=at(.5,0),foot=at(.5,1)
    assert.ok(foot.y>top.y&&foot.depth<top.depth+1,w+' '+t)
  }
})

test('the live meadow takes the back of the leaf without clipping the fox’s eyes',()=>{
  const index=ids.indexOf('genie')
  for(const [w,h] of screens){
    const {at:xy}=leaf(w,h,stageTime(index,cuts[index]-overlap[index]))
    for(let i=0;i<14;i++){
      const a=xy(i/14,0),b=xy((i+1)/14,0),e=xy(i/14,1)
      assert.ok((b.x-a.x)*(e.y-a.y)>(b.y-a.y)*(e.x-a.x))
    }
    for(let t=172.31;t<173.35;t+=.045){
      const card=leaf(w,h,t),f=postcardFrame(w,h,t)
      for(const x of [329,410,633]){
        const [px,py]=at(f,x,315)
        assert.ok(Math.abs((px-card.px)/card.sourceW)<.46)
        assert.ok(Math.abs((py-card.py)/card.sourceH)<.46)
      }
    }
  }
})

test('the plate is at one-to-one scale as the last physical edge clears the frame',()=>{
  for(const [w,h] of screens){
    for(let t=173.11;t<=arrival;t+=.013){
      const card=leaf(w,h,t)
      same(card.ratio,1)
      for(const u of [.04,.96])for(const v of [.04,.96]){
        const p=card.at(1-u,v)
        same(p.x,card.px+(u-.5)*card.sourceW)
        same(p.y,card.py+(v-.5)*card.sourceH)
      }
    }
    const {at:xy}=leaf(w,h,arrival)
    assert.ok(xy(.96,.04).x<0&&xy(.96,.04).y<0)
    assert.ok(xy(.04,.96).x>w&&xy(.04,.96).y>h)
  }
})
