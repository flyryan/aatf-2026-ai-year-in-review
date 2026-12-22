import test from 'node:test'
import assert from 'node:assert/strict'
import {flight} from '../src/october/people/court.ts'
import {deck,hole,rim} from '../src/october/people/board.ts'
import {camera,windowView} from '../src/october/people/stage.ts'

test('the high gym window meets the clinic window with the same position and span',()=>{
  for(const [w,h] of [[320,860],[412,847],[850,880],[1280,720],[2048,840]]){
    function glass(clinic){
      const [x,y,width,height]=windowView(clinic)
      const f=camera(w,h,x,y,width,height)
      return [x-f.left,y-f.top,clinic?167:107].map(v=>Math.round(v*w/f.width))
    }
    assert.deepEqual(glass(false),glass(true))
  }
})

test('the cutout is at the diagonal intersection of the last 18 inches of the board',()=>{
  const collinear=([x,y],[a,b],[u,v])=>assert.ok(Math.abs((a-x)*(v-y)-(b-y)*(u-x))<1e-8)
  collinear(deck(30,0),hole,deck(48,24))
  collinear(deck(30,24),hole,deck(48,0))
  collinear(deck(0,12),hole,deck(48,12))
  // Check the projected opening against the deck itself, including the near lip.
  for(const [i,[x,y]] of [[42,12],[39,15],[36,12],[39,9]].entries()){
    const [a,b]=deck(x,y),[u,v]=rim[i*rim.length/4]
    assert.ok(Math.hypot(u-a,v-b)<1e-8)
  }
})

test('The demonstration and Apollo release at the hand, fly a parabola and brake at the hole',()=>{
  for(const robot of [false,true]){
    const p=flight(0,robot)
    for(const t of [-.0001,.0001]){
      const [x,y]=flight(t,robot)
      assert.ok(Math.hypot(x-p[0],y-p[1])<.1)
    }
    let accel
    for(let i=1;i<72;i++){
      const [x0,y0]=flight((i-1)/60,robot),[x,y]=flight(i/60,robot),[x2,y2]=flight((i+1)/60,robot)
      accel??=y2-2*y+y0
      assert.ok(accel>0&&Math.abs(y2-2*y+y0-accel)<1e-7)
      assert.ok(x>x0&&Math.abs(x2-2*x+x0)<1e-7)
    }
    const [start,top]=deck(27,12)
    assert.equal(flight(1.2,robot)[0],start)
    let last=start
    for(let frame=0;frame<=42;frame++){
      const [x,y]=flight(1.2+frame/120,robot)
      const surface=top+(x-start)*(hole[1]-top)/(hole[0]-start)
      assert.ok(x>=last&&x<=hole[0]&&surface>=y&&surface-y<5)
      last=x
    }
    assert.equal(last,hole[0])
    const [x,y]=flight(1.78,robot)
    assert.ok(x===hole[0]&&y>Math.max(...rim.map(p=>p[1]))+14)
  }
})
