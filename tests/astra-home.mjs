import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {singer} from '../src/astra/body.ts'
import {Swim} from '../src/astra/swim.ts'
import {framing,glassWindow,opticalPull} from '../src/astra/home.ts'
import {rim} from '../src/astra/hand.ts'
import {place} from '../src/astra/route.ts'

const formats=[.414,9/16,1,4/3,1.59,16/9,2.17,2.39]

test('The two lenses give one continuous pull through the water',()=>{
  for(const ratio of formats){
    let previous=1,velocity=0
    for(let i=0;i<=171;i++){
      const t=48.84+i/60
      const {cx,cy,extent}=framing(t,ratio)
      const w=glassWindow(extent,ratio)
      const magnification=w.width/extent/opticalPull(t,ratio)
      if(i===0)assert.equal(magnification,1)
      assert(magnification<=previous+.000001)
      const v=(magnification-previous)*60
      assert(Math.abs(v-velocity)<.03,'Second zoom at '+t+' in '+ratio)
      previous=magnification
      velocity=v
      const dx=Math.abs(cx-rim.x),dy=Math.abs(cy-rim.y-104)
      assert(w.width/2+.0001>=Math.min(extent/2+dx,54)+Math.abs(w.x))
      assert(w.height/2+.0001>=Math.min(extent/(2*ratio)+dy,44))
    }
  }
})
test('Both flukes and the nose clear the sloping sides of the water glass',()=>{
  const c=new PerspectiveCamera(),body=singer(),swim=new Swim(),v=new Vector3()
  const {position:p,guide:g}=body.attributes
  for(const ratio of formats){
    for(let i=0;i<171;i+=3){
      const t=48.84+i/60
      const {extent}=framing(t,ratio)
      const box=glassWindow(extent,ratio)
      place(c,t,ratio)
      swim.pose(t)
      for(let j=0;j<p.count;j+=37){
        swim.send(v,[p.getX(j),p.getY(j),p.getZ(j)],g.getW(j)).project(c)
        const x=box.x+.5*box.width*v.x,y=box.y-.5*box.height*v.y
        assert(Math.abs(x)<54-7*(y-60)/77-3)
        assert(y>67&&y<146-10*(x/47)**2)
      }
    }
  }
  body.dispose()
})

test('The return keeps the glass, eyes and pencil contact on screen even at the extremes',()=>{
  for(const ratio of [.36,...formats,2.76]){
    for(const low of [true,false])for(let i=0;i<=264;i++){
      const {extent,cx,cy}=framing(51.2+i/60,ratio,low)
      assert(cx-.5*extent<rim.x-61 && cx+.5*extent>(i<18?696:778))
      assert(cy-.5*extent/ratio<125 && cy+.5*extent/ratio>490)
    }
  }
})
