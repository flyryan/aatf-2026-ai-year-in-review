import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {singer} from '../src/astra/body.ts'
import {Swim} from '../src/astra/swim.ts'
import {constellations} from '../src/astra/constellation.ts'
import {hits} from '../src/astra/cues.ts'
import {Contact} from '../src/astra/surf.ts'
import {release} from '../src/astra/spray.ts'

const up=hits.breach[0]

test('The crest follows the actual moving hull at the waterline',()=>{
  const body=singer(),swim=new Swim(),wave=new Contact(body)
  assert.equal(wave.edge.length,128)
  const a=new Vector3(),b=new Vector3()
  for(let frame=4;frame<=116;frame++){
    swim.pose(up+frame/60)
    wave.update(swim)
    for(const [i,p] of wave.edge.entries()){
      assert(Math.abs(p.y)<1e-7)
      assert(p.distanceTo(wave.centre)>.46)
      // Find a segment of this meridian which contains the sampled
      // point, without assuming a monotonic curve around the snout.
      const rows=wave.sections[i]
      let touches=false
      for(let j=1;j<rows.length;j++){
        swim.send(b,rows[j].p,rows[j].at)
        if(j>1&&a.y<0&&b.y>=0&&a.lerp(b,-a.y/(b.y-a.y)).distanceTo(p)<1e-6){
          touches=true
          break
        }
        a.copy(b)
      }
      assert(touches,'Floating crest at '+frame+' along meridian '+i)
    }
  }
  body.dispose()
})

test('The first spray starts on the water, later beads shed from above',()=>{
  const body=singer(),stars=constellations(body),spray=release(stars)
  const {position:p,movement:m,style:s}=spray.attributes
  const groups=new Set()
  let first=Infinity,highest=0
  for(let i=0;i<p.count;i++){
    const t=m.getW(i),kind=s.getY(i)
    first=Math.min(first,t)
    highest=Math.max(highest,p.getY(i))
    assert(t>=up&&t<up+4)
    assert(s.getZ(i)>0&&s.getZ(i)<2.5)
    if(kind===2){
      assert(t>up+.1&&p.getY(i)>0)
    }else{
      assert.equal(p.getY(i),0)
      assert(m.getY(i)>0)
    }
    groups.add(kind)
  }
  assert(first<up+.04&&highest>10)
  assert.deepEqual(groups,new Set([0,1,2]))
  body.dispose()
  stars.dispose()
  spray.dispose()
})
