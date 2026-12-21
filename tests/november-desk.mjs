import test from 'node:test'
import assert from 'node:assert/strict'
import {at as project} from '../src/august/stage.ts'
import {fold,onChart,route,trace} from '../src/november/manifest.ts'
import {receiverLift} from '../src/november/telephone.ts'
import {departureView} from '../src/november/crossing/index.ts'
import {deskTime,deskView,groove,hoistSpan,plateMotion} from '../src/november/crossing/office.ts'
import {hit} from '../src/november/crossing/timing.ts'
import {at,deskInserts,presentation} from '../src/november/timing.ts'

const sizes=[[390,844],[1080,1920],[768,1024],[900,900],[1120,1000],[1280,1024],[1920,1080],[2560,1080]]
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)

test('The dossier opens before the route is traced. It stops at a question, not a delivery',()=>{
  near(fold(0).x,0)
  near(fold(3.085).lift,1)
  near(fold(3.65).x,392)
  assert.equal(trace(3.65),0)
  assert.equal(trace(4.61),1)
  assert.deepEqual(route(0),onChart(103.82,1.31))
  const [x,y]=onChart(113.5,28.4)
  assert.deepEqual(route(1),[x,y+41])
  assert.equal(departureView(at.departure+4.61).fade,0)
})

test('A readable nameplate follows the investigation before either clamp descends',()=>{
  let shown=0,firstReach
  for(let f=0;f<610;f++){
    const time=at.departure+f/60
    const {fade,desk}=departureView(time)
    const {lift,reach}=plateMotion(desk)
    if(reach>0){
      firstReach??=time
      assert.equal(fade,1)
    }else if(fade===1)shown++
    if(time<=presentation(hit.unlatch))assert.equal(lift,0)
  }
  assert.ok(shown>=2.25*60)
  assert.ok(firstReach>presentation(hit.unlatch)-1)
  near(departureView(presentation(hit.unlatch)).desk,hit.unlatch)
})

test('The phone and the empty holder share one uninterrupted move before the return',()=>{
  const call=deskInserts[1].start,land=presentation(hit.reseat)
  const down=call+5.83
  assert.ok(receiverLift(2)>80)
  near(receiverLift(down-call),0)
  near(deskTime(land,1),hit.reseat)
  for(const [w,h] of sizes){
    let previous,empty=0,arrivals=0,seen=false
    const span=hoistSpan(w,h)
    for(let f=0;f<=11*60;f++){
      const time=at.return-1+f/60,t=deskTime(time,1)
      const {visible,lift}=plateMotion(t,span)
      const [x,y]=groove(w,h,t)
      if(previous){
        const step=Math.hypot((x-previous[0])/w,(y-previous[1])/h)
        assert.ok(step<.021,'Camera jump at '+time)
      }
      previous=[x,y]
      if(time<down)assert.ok(!visible)
      if(time<call+4)assert.ok(x>w,'The phone should open the shot')
      if(!visible&&x<w*.86)empty++
      if(!seen&&visible)arrivals++
      if(seen)assert.ok(visible)
      if(time<land)assert.ok(lift>0)
      seen=visible
    }
    assert.ok(empty>=30,'Missing the empty seat on '+w+'x'+h)
    assert.equal(arrivals,1)
    for(const t of [hit.unlatch-.98,hit.lowerAt,hit.reseat+.88]){
      // Include the lower edge of the tilted nameplate and the open jaws.
      assert.ok(project(deskView(w,h,t),735,665+(52-span)*.54)[1]<0,'Hoist visible at the edge of '+w+'x'+h)
    }
  }
})
