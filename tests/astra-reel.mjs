import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,PerspectiveCamera} from 'three'
import {pitch,stride,teeth,axle,radius,format,aim,pull,rack,feed,speed,thread,loopLength} from '../src/astra/roller.ts'
import {drive,threading,flatbed} from '../src/astra/projector.ts'
import {hits,duration} from '../src/astra/cues.ts'

test('The last pencil tap gets an exact full-bleed exposure at the start of the pull',()=>{
  const c=new PerspectiveCamera()
  assert.equal(rack,hits.film[0])
  assert.equal(feed(rack),0)
  assert.equal(speed(rack),0)
  for(const ratio of [.414,9/16,1,4/3,16/9,2.4]){
    const {picture,tall}=format(ratio)
    aim(c,pull,ratio)
    for(const x of [-1,1])for(const y of [-1,1]){
      const v=new Vector3(x*1.942,y*picture,0).project(c)
      assert(Math.abs(v.x-(tall?y:x))<1e-10)
      assert(Math.abs(v.y-(tall?-x:y))<1e-10)
    }
  }
})

test('Frame lines cross the light on all five beats, running on into the scanner',()=>{
  for(const [j,t] of hits.film.slice(1).entries())assert(Math.abs(feed(t)-stride*(.5+j))<1e-8)
  assert(Math.abs(feed(duration)-stride*5)<1e-8)
  assert(Math.abs(speed(duration)-10)<1e-8)
  for(const low of [false,true])for(let f=0;f<157;f++){
    const t=pull+f/60
    const actual=(feed(t+.00001,low)-feed(t-.00001,low))/.00002
    assert(Math.abs(speed(t,low)-actual)<1e-6)
  }
})

test('The repeat print coasts to frame six and lands on the first pixel grid',()=>{
  assert.equal(loopLength,59.2)
  const pos=t=>feed(t,false,true)
  const swap=pos(rack+1.4)
  // Both desk frames lie beyond the eight-unit film mesh at the swap.
  assert(swap>8+stride/2&&swap<6*stride-8-stride/2)
  for(let f=0;f<=240;f++){
    const t=loopLength-4+f/60
    if(t<=duration)assert(Math.abs(pos(t)-feed(t))<1e-9)
    const v=speed(t,false,true)
    const actual=(pos(t+.00001)-pos(t-.00001))/.00002
    assert(Math.abs(v-actual)<1e-6&&v>=0&&v<=10)
    if(t>=loopLength-.8){
      assert(Math.abs(pos(t)-6*stride)<1e-8)
      assert(v<1e-8)
    }
  }
  for(const ratio of [.414,9/16,1,4/3,16/9,2.4]){
    const c=new PerspectiveCamera(),first=new PerspectiveCamera()
    aim(first,pull,ratio)
    let last=1
    for(let f=0;f<=96;f++){
      const glow=aim(c,duration+f/60,ratio,false,true)
      assert(glow<=last&&glow>=0)
      last=glow
    }
    assert(c.projectionMatrix.equals(first.projectionMatrix))
    assert(c.matrixWorld.equals(first.matrixWorld))
  }
})

test('No slipping at either sprocket. The ten teeth meet the perforations through the turn',()=>{
  for(const ratio of [.414,1,16/9]){
    const {row,edge}=format(ratio)
    for(const g of [threading(edge),flatbed(edge),drive(row)]){
      for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite))
      const n=g.attributes.position.count
      assert(g.index.array.every(i=>i<n))
      g.dispose()
    }
    for(let f=0;f<133;f++){
      const travel=feed(rack+f/60)
      const rotation=(pitch/2-travel)/radius
      for(let i=0;i<teeth;i++){
        let a=rotation+Math.PI*2*i/teeth
        a=Math.atan2(Math.sin(a),Math.cos(a))
        if(Math.abs(a)>Math.PI/2)continue
        const x=Math.sign(a)*axle+a*radius
        const hole=(x+travel-pitch/2)/pitch
        assert(Math.abs(hole-Math.round(hole))<1e-10)
        const tip=new Vector3(Math.sign(a)*axle+Math.sin(a)*radius,row,(Math.cos(a)-1)*radius)
        assert(tip.distanceTo(new Vector3(...thread(x,row)))<1e-10)
      }
    }
  }
})
