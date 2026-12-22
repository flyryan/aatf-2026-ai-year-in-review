import test from 'node:test'
import assert from 'node:assert/strict'
import {WakePaths,startFall} from '../src/astra/fall.ts'
import {spring,birth} from '../src/astra/turrets.ts'
import {carried} from '../src/astra/wake.ts'
import {Swim} from '../src/astra/swim.ts'
import {point} from '../src/astra/route.ts'
import {hits} from '../src/astra/cues.ts'

test('Water spills from the moving spout and the wake stays on each tip after a seek',()=>{
  const paths=new WakePaths(),swim=new Swim(),tip=point([0,0,0])
  assert(startFall>birth(...spring))
  for(let i=51*60;i>=39*60;i--){
    const t=i/60
    swim.pose(t)
    for(const [side,dir] of [[0,-1],[1,1]]){
      const fin=point(swim.tip(dir)),tail=point(swim.at([-8.56,.267,3.338*dir]))
      assert(paths.read(tip,paths.fins[side],t).distanceTo(fin)<.005)
      assert(paths.read(tip,paths.tail[side],t).distanceTo(tail)<.005)
    }
    if(t<startFall)continue
    const origin=point(paths.water(t,0,0))
    assert(origin.distanceTo(point(swim.at(spring)))<.001)
    assert(paths.water(t,1.51,0)[1]<origin.y-6)
  }
})

test('Each passing note reaches the near fin before the flukes',()=>{
  const t=hits.song[0]
  assert.equal(carried(t,-.75),0)
  assert(carried(t+.65,-.75)>.7)
  assert.equal(carried(t+.65,-8.56),0)
  assert(carried(t+1.23,-8.56)>.65)
})
