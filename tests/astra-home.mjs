import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {singer} from '../src/astra/body.ts'
import {Swim} from '../src/astra/swim.ts'
import {aperture,studio,optics,framing,glassWindow,opticalPull} from '../src/astra/home.ts'
import {rim} from '../src/astra/hand.ts'
import {place} from '../src/astra/route.ts'

const formats=[.414,9/16,1,4/3,1.59,16/9,2.17,2.39]

test('The drop magnifies continuously, with no reverse zoom as refraction subsides',()=>{
  for(const ratio of [.36,...formats,1.2,2.76]){
    let previous=0,velocity=0
    for(let f=0;f<120;f++){
      const t=7.6+f/60
      const {cx,cy,extent}=studio(t,ratio)
      const {x,y,scale,radius,opacity,power}=aperture(t,ratio,extent)
      // The masked camera must fill the drop or the full frame on both axes.
      for(const [centre,target,size] of [[cx,x,1],[cy,y,1/ratio]]){
        const bound=.5*size+Math.abs(target-centre)/extent
        assert(scale*size*.5+1e-6>=Math.min(radius,bound))
      }
      // Centre derivative of the spherical sampling function in lens.ts.
      const m=scale*(1+.255*.8*power)/opticalPull(t,ratio)
      const v=(m-previous)*60
      assert(m>=previous-1e-6&&m<=1+1e-6)
      if(f>5)assert(Math.abs(v-velocity)<.1)
      if(f>=115){
        assert(Math.abs(m-1)<1e-6)
        assert.equal(opacity,0)
        assert.equal(power,0)
      }
      if(f>0){
        const [dx,dy,,k]=optics(t,ratio)
        assert(Math.abs(dx*radius+scale)<1e-6&&Math.abs(dy*radius*ratio-scale)<1e-6)
        assert.equal(k,power)
      }
      previous=m;velocity=v
    }
  }
  for(const t of [0,9.6,48.84,51.7,57.6])assert.equal(optics(t,16/9),undefined)
})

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
