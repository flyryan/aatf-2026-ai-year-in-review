import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,PerspectiveCamera} from 'three'
import {bascule} from '../src/september/bascule.ts'
import {balcony,dart,chase,wing,deckHalfWidth,clearSpan,cameraAt,paperInView,reflected} from '../src/september/crossing.ts'

test('the same paper dart and camera pass under the central span in that order',()=>{
  let fore=false,behind=false
  for(let n=-244;n<935;n++){
    const t=n/120,p=dart(t),eye=chase(t)
    assert.ok(p.position.z<eye.position.z)
    assert.ok(eye.position.z>chase(t+.001).position.z)
    assert.ok(p.position.z>dart(t+.001).position.z)
    const nose=new Vector3(1,0,0).applyQuaternion(p.rotation)
    const velocity=dart(t+.001).position.sub(p.position).normalize()
    assert.ok(velocity.dot(nose)>.975)
    for(const point of [eye.position,p.position,...[-1,1].map(s=>new Vector3(-.536,.105,.438*s)
      .multiplyScalar(wing).applyQuaternion(p.rotation).add(p.position))]){
      assert.ok(point.y>1.5)
      if(Math.abs(point.z)<deckHalfWidth){
        assert.ok(Math.abs(point.x)<clearSpan/2-4)
        assert.ok(point.y<9.57-5*(point.x/31)**2-1)
      }
    }
    if(p.position.z<deckHalfWidth&&eye.position.z>deckHalfWidth)fore=true
    if(p.position.z< -deckHalfWidth&&eye.position.z< -deckHalfWidth)behind=true
  }
  assert.ok(fore&&behind)
})

test('framing changes with the viewport without swapping the flight path',()=>{
  const cam=new PerspectiveCamera()
  for(const [w,h] of [[1920,1080],[2560,960],[820,1180],[390,844]]){
    for(let i=-38;i<209;i++){
      const t=i/30
      cameraAt(cam,w,h,t)
      const {x,y,z}=dart(t).position.project(cam)
      assert.ok(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<1)
      assert.ok(cam.position.equals(chase(t).position))
    }
  }
})

test('the nose leads both illuminated wing tips in the picture through the bridge and pull-up',()=>{
  const cam=new PerspectiveCamera()
  for(const [w,h] of [[1920,1080],[2560,960],[820,1180],[390,844]]){
    for(let i=-120;i<=906;i++){
      const t=i/120
      cameraAt(cam,w,h,t)
      const {position,rotation}=dart(t)
      const point=(x,y,z)=>new Vector3(x,y,z).multiplyScalar(wing)
        .applyQuaternion(rotation).add(position).project(cam)
      const nose=point(.664,0,0)
      const tips=[-1,1].map(s=>point(-.536,.105,.438*s))
      const width=Math.abs(tips[1].x-tips[0].x)*w
      const rise=(nose.y-(tips[0].y+tips[1].y)*.5)*h
      assert.ok(rise>width*.11, `end-on silhouette at ${t}s in ${w}x${h}`)
      if(t>=0&&t<6.67){
        assert.ok(tips.every(p=>p.y<nose.y), `inverted paper at ${t}s`)
        assert.ok(tips.every(p=>Math.abs(p.x)<1&&Math.abs(p.y)<1))
      }
    }
  }
})

test('the climbing dart clears the top once and cannot project back through the lens',()=>{
  for(const [w,h] of [[1920,1080],[390,844],[320,932]]){
    const camera=new PerspectiveCamera()
    let cleared=false
    for(let i=864;i<=1005;i++){
      const t=i/120
      cameraAt(camera,w,h,t)
      const pose=paperInView(camera,t)
      if(!pose){assert.ok(cleared);continue}
      const above=[[.664,0,0],[-.536,.105,-.438],[-.536,.105,.438],[-.454,-.196,0]].every(v=>
        new Vector3(...v).multiplyScalar(wing).applyQuaternion(pose.orientation).add(pose.position)
          .applyMatrix4(camera.projectionMatrix).y>1)
      if(cleared)assert.ok(above)
      cleared=above
    }
    assert.ok(cleared)
  }
})

test('the dart dives in past the top of the frame without crossing Skunky’s head',()=>{
  const cam=new PerspectiveCamera(),p=new Vector3()
  for(const [w,h] of [[1920,1080],[2560,1080],[1080,1920],[390,844]]){
    let seen=false
    for(let i=-300;i<=-60;i++){
      const t=i/120
      cameraAt(cam,w,h,t)
      const pose=paperInView(cam,t)
      if(!pose)continue
      const {position,rotation}=dart(t),b=balcony(w,h,t)
      const points=[[.6,0,0],[-.536,.105,.438],[-.536,.105,-.438],[-.45,-.12,0]].map(q=>{
        p.set(...q).multiplyScalar(wing).applyQuaternion(rotation).add(position).project(cam)
        return [(p.x+1)*w/2,(1-p.y)*h/2]
      })
      const bottom=Math.max(...points.map(q=>q[1])),right=Math.max(...points.map(q=>q[0]))
      if(bottom<0)continue
      if(!seen)assert.ok(Math.min(...points.map(q=>q[1]))<0,'enters below the top edge at '+t)
      seen=true
      // The nose is at (366, 140) in the painting and the crown at y=40.
      const nose=b.x+b.k*(366*Math.cos(b.roll)-140*Math.sin(b.roll))
      const crown=b.y+b.k*(366*Math.sin(b.roll)+40*Math.cos(b.roll))
      assert.ok(bottom<crown||right<nose+.05*w,`${w}x${h} at ${t}`)
    }
    assert.ok(seen)
  }
})

test('both paws stay on the handrail as the camera passes above the airship',()=>{
  for(const [w,h] of [[390,844],[820,1180],[768,768],[1280,720],[2560,960]]){
    let last=0
    for(let i=-180;i<=72;i++){
      const {x,y,k,roll}=balcony(w,h,i/60)
      const top=(u,v)=>[x+k*(u*Math.cos(roll)-v*Math.sin(roll)),y+k*(u*Math.sin(roll)+v*Math.cos(roll))]
      const [left,rail]=top(0,329),[right,end]=top(600,329)
      for(const u of [292,357]){
        const [px,py]=top(u,329)
        assert.ok(Math.abs(py-rail-(px-left)*(end-rail)/(right-left))<1e-7)
      }
      assert.ok(k>=last)
      const onCamera=top(325,144)[0]<w&&top(435,23)[1]<h
      if(last&&(onCamera||Math.min(rail,end)<h))assert.ok(k<last*1.035)
      last=k
      if(i===72){
        assert.ok(Math.min(rail,end)>h)
        assert.ok(top(325,139)[0]>w||top(325,24)[1]>h)
      }
    }
  }
})

test('the camera rises over the rail faster than the water moves below it',()=>{
  for(const [w,h] of [[390,844],[820,1180],[768,768],[1024,900],[1280,720],[2560,960]]){
    const cam=new PerspectiveCamera()
    cameraAt(cam,w,h,-2)
    // Follow a single point on the water rather than its moving ripples.
    const ray=new Vector3(0,-.58,0).unproject(cam).sub(cam.position).normalize()
    const water=cam.position.clone().addScaledVector(ray,-cam.position.y/ray.y)
    function clearance(t){
      const {x,y,k,roll}=balcony(w,h,t)
      const rail=(y+329*k/Math.cos(roll)+(.5*w-x)*Math.tan(roll))/h
      cameraAt(cam,w,h,t)
      return rail-(1-water.clone().project(cam).y)*.5
    }
    const early=clearance(-2),pass=clearance(-1),over=clearance(-.65)
    assert.ok(pass-early>(w/h<.6?.04:.075),w+'x'+h)
    assert.ok(over>pass+.04)
  }
})

test('the water carries the dart’s reflection under it all along the river, then loses it on the climb',()=>{
  const cam=new PerspectiveCamera()
  for(const [w,h] of [[1920,1080],[2560,960],[820,1180],[390,844]]){
    let last
    for(let i=0;i<=960;i++){
      const t=i/120
      cameraAt(cam,w,h,t)
      const flight=dart(t),image=reflected(cam.position,flight)
      const screen=(pose,span,flip,v)=>{
        const p=new Vector3(...v).multiplyScalar(span).applyQuaternion(pose.rotation)
        if(flip)p.y*=-1
        p.add(pose.position).project(cam)
        return [(p.x+1)/2,(1-p.y)/2]
      }
      const center=screen(image,image.span,true,[0,0,0])
      if(last&&t<7)assert.ok(Math.abs(center[1]-last)<.035,`jumps at ${t}s in ${w}x${h}`)
      last=center[1]
      // Clear of the water before the whale comes up through it.
      if(t>=7.15&&t<7.6)assert.ok(screen(image,image.span,true,[.664,0,0])[1]>1,`still in view at ${t}s in ${w}x${h}`)
      if(t<2.6||t>6.6)continue
      const paper=screen(flight,wing,false,[0,0,0])
      const nose=screen(image,image.span,true,[.664,0,0]),keel=screen(flight,wing,false,[-.454,-.196,0])
      assert.ok(center[1]<1&&nose[1]<.95,`out of view at ${t}s in ${w}x${h}`)
      assert.ok(nose[1]>keel[1],`touches the paper at ${t}s in ${w}x${h}`)
      assert.ok(Math.abs(center[0]-paper[0])<.06,`drifts sideways at ${t}s in ${w}x${h}`)
    }
  }
})

test('the two embankments are continuous at the waterline',()=>{
  const panels=bascule().filter(p=>p.skin==='wharf')
  for(const s of [-1,1]){
    const bank=panels.filter(({p})=>s*p[0][0]>0).sort((a,b)=>b.p[0][2]-a.p[0][2])
    assert.ok(bank.length>1)
    for(let i=1;i<bank.length;i++){
      const far=bank[i-1].p[2],near=bank[i].p[3]
      assert.ok(near[1]<0)
      assert.deepEqual(far,near)
    }
  }
})
