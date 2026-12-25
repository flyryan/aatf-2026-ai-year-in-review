import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {view} from '../src/riemann/light.ts'
import {bound,lights,glass} from '../src/october/shutters.ts'
import {years,dialCamera,illuminated,needleY,lineY,beacons,readEnd,revealYear,clock,clearDials,opening} from '../src/riemann/ephemeris.ts'
import edit from '../art/riemann/edit.json' with {type:'json'}
import {stageTime,filmTime,imageLevel,excerpt,lastFrame,aperture} from '../src/riemann/interview.ts'
import {progress,begin,answer,release,filled,launch,tip,ports,sparks,trajectory,burstEnd} from '../src/riemann/partners.ts'
import {focus,stop} from '../src/riemann/observatory.ts'
import {approach,dolly,riverTime} from '../src/riemann/river.ts'
import {pubCamera,pint} from '../src/riemann/tavern.ts'
import {gesture,position,landing} from '../src/riemann/choreography.ts'
import {reflex} from '../src/riemann/reflection.ts'
import {bird,unit,dot,delta,project} from '../src/riemann/origami.ts'
import {positionInWord,lockup,inkAt,clearTitle} from '../src/riemann/verdict.ts'
import {lattice,fileCount} from '../src/riemann/tracery.ts'
import {aisle,waves} from '../src/riemann/lightfield.ts'
import {facets,crystalCentre,shard,shatter} from '../src/riemann/crystal.ts'
import {closeCamera} from '../src/riemann/closeup.ts'
import {words,handle,announcement} from '../src/riemann/letter.ts'
import {captions,cuts,cues,length,stillTime} from '../src/riemann/story.ts'

test('the camera travels into one pane without reversing or missing the window',()=>{
  for(const [w,h] of [[1920,1080],[844,390],[900,900],[430,932],[1080,1920]]){
    const v=view(w,h)
    let depth=Infinity
    for(let i=0;i<=520;i++){
      const g=dolly(i/100,v)
      assert.ok(g.z<depth)
      depth=g.z
      if(g.z<6.35){
        const x=g.u+(329.6-g.x)*g.f/g.z
        const y=g.v+(234.9-g.y)*g.f/g.z
        assert.ok(Math.max(x,v.w-x)<36*.179*g.f/g.z)
        assert.ok(Math.max(y,v.h-y)<53*.221*g.f/g.z)
      }
    }
  }
})

test('November moves from the first ripple through the arch without holding or speeding up at the edit',()=>{
  assert.equal(riverTime(-approach),0)
  assert.equal(riverTime(5.24),5.24)
  const v=view(1600,900)
  for(let i=0;i<877;i++){
    const t=i/120-approach,step=1/120
    const speed=(riverTime(t+step)-riverTime(t))/step
    assert.ok(speed>.22&&speed<.92,'dolly rate '+speed+' at '+t)
    assert.ok(dolly(riverTime(t),v).z>dolly(riverTime(t+step),v).z)
  }
  const before=riverTime(0)-riverTime(-1/60),after=riverTime(1/60)-riverTime(0)
  assert.ok(Math.abs(after/before-1)<.005,'velocity changed at the edit')
  for(const [w,h] of [[1920,1080],[1024,1024],[430,932]]){
    for(let i=0;i<=17;i++){
      const {shade,words}=copyAt(i/10,w,h,true)
      assert.equal(shade,0)
      assert.equal(words,'')
    }
    assert.match(copyAt(2.75,w,h,true).words,/Three mathematicians/)
    assert.match(copyAt(1.3,w,h).words,/Three mathematicians/)
  }
})

test('three glasses stay in the frame for two seconds before the move onto the coaster',()=>{
  for(const [w,h] of [[320,830],[390,844],[1080,1920],[768,1024],[960,960],[1110,970],[1170,990],[1920,1080],[2560,1080]]){
    const v=view(w,h)
    let size=0
    for(let frame=130;frame<480;frame++){
      const t=frame/30
      const m=pubCamera(t,v)
      const scale=m.f/(m.dist*m.cs+m.eye*m.sn)
      assert.ok(scale>=size,'camera backed away at '+t+' on '+w+' by '+h)
      size=scale
      if(frame<155||frame>215)continue
      for(const j of [0,1,2]){
        const {top,r,base}=pint(m,j)
        assert.ok(top.x>r&&top.x<v.w-r)
        assert.ok(base.x>r&&base.x<v.w-r)
        assert.ok(top.y>v.h*.30&&base.y<v.h*.93)
        if(!v.portrait)assert.ok(top.x-r>.44*v.w)
      }
    }
  }
})
test('the switch leaves two seconds of black, three seconds of the heading alone, then the chirp and the post',()=>{
  assert.equal(cuts.later-cuts.black,2)
  assert.equal(cuts.post-cuts.later,3)
  for(const [w,h] of [[1600,900],[1200,1080],[980,980],[1024,1366],[393,852]]){
    const v=view(w,h),{start,ratio,when}=announcement(v)
    const top=v.h*.544-start*(ratio/2+159/650)
    assert.ok(when-start*.052>v.h*.03&&when<top-.07*start)
    assert.ok(v.h*.544+start*(ratio/2+80/650)<v.h*.927)
  }
  assert.equal(handle,'@__alpoge__')
  assert.equal(words,'I believe I have, working with Claude, discovered a proof¹ of the Riemann Hypothesis.')
  assert.ok(cues.some(([t,line])=>t===cuts.post&&line.startsWith('November 20, 2026')&&line.includes('Scott Armstrong')&&line.includes('ftw ?')))
  assert.ok(cues.some(([t,line])=>t===cuts.letter&&line.includes('Levent Alpöge')&&line.includes(words)))
  assert.ok(cuts.spark-cuts.letter>=6)
  for(let t=cuts.black;t<cuts.later;t+=.017)assert.ok(stillTime(t)>=cuts.black&&stillTime(t)<cuts.later)
  for(let t=cuts.later;t<cuts.post;t+=.017)assert.ok(stillTime(t)>=cuts.later&&stillTime(t)<cuts.post)
  assert.ok(stillTime(cuts.post)>cuts.post+.35&&stillTime(cuts.post)<edit.hold.at-3.5)
  const html=readFileSync('riemann.html','utf8')
  assert.ok(html.includes('max="'+length+'"'))
  assert.ok(html.includes('https://x.com/scottnarmstrong/status/2123773647919661288'))
  assert.ok(html.includes('https://alpo.ge/remark.pdf'))
})

test('the October limits close on the axis before the crossing',()=>{
  assert.equal(stop(stageTime(cuts.iris)),bound(29))
  assert.equal(stop(stageTime(cuts.iris)),160.5)
  assert.equal(stop(stageTime(cuts.crossing)),0)
  assert.ok(lights.every(({x})=>x===glass.x))
  for(let i=0;i<400;i++)assert.ok(stop(30+i/100)>=stop(30+(i+1)/100))
  for(const [w,h] of [[1920,1080],[844,390],[900,900],[430,932],[1080,1920]]){
    const v=view(w,h)
    const {y,r,feet,actor}=focus(v,32.53)
    assert.ok(y-r>0&&r<v.w*.43)
    assert.ok(feet<v.h)
    assert.ok(y+r*1.32<feet-actor*v.h*.000364*477)
  }
})

test('the front traces 167 years, and the back only lights up when the two paths meet',()=>{
  assert.equal(years,167)
  assert.equal(illuminated(stageTime(release),ports),0)
  for(const [n,start,end] of [[years,35.95,40.08],[ports,stageTime(release),stageTime(filled)+.1]]){
    const counts=new Set()
    for(let t=start;t<end;t+=1/120)counts.add(illuminated(t,n))
    assert.deepEqual([...counts],Array.from({length:n+1},(_,i)=>i))
  }
})

test('Numberphile stays in the stationary glass through the final breath and the switch',()=>{
  assert.equal(excerpt.at,cuts.numberphile)
  assert.ok(Math.abs(lastFrame-excerpt.at-8.96)<1e-8)
  assert.ok(lastFrame<edit.switchOff&&edit.switchOff-lastFrame<.5)
  assert.equal(stageTime(cuts.duet),52)
  assert.equal(filmTime(stageTime(length)),length)
  for(const [w,h] of [[1920,1080],[844,390],[1161,1000],[1159,1000],[390,844]]){
    const v=view(w,h),locked=aperture(v,excerpt.at)
    const {x,y,k,tilt}=locked
    assert.equal(tilt,1)
    assert.ok(x-306*k>0&&x+306*k<v.w&&y-306*k>0&&y+306*k<v.h)
    for(let i=0;i<224;i++){
      const s=excerpt.at+(i+.5)/25
      assert.equal(imageLevel(s),1)
      assert.deepEqual(aperture(v,s),locked)
    }
  }
  const caption=s=>copyAt(s,1280,720).words
  assert.match(caption(17),/quasi-Riemann hypothesis.*still open/)
  assert.ok(!caption(excerpt.at+8).includes('Who knows'))
  assert.ok(caption(edit.switchOff).includes('Who knows'))
  assert.equal(imageLevel(edit.switchOff),1)
  assert.equal(imageLevel(cuts.black),0)
  assert.equal(caption(cuts.black),'')
})

test('gold hands off at the spindle, red overtakes, and they launch from one position',()=>{
  assert.ok(begin<answer&&answer<release)
  assert.equal(progress(0,answer),1)
  assert.equal(progress(1,answer),0)
  assert.ok(progress(1,release-.4)>progress(0,release-.4))
  for(const id of [0,1]){
    for(const t of [answer,release])assert.ok(Math.hypot(...tip(id,t))<1e-6)
    const [x,y]=tip(id,launch)
    assert.ok(Math.hypot(x,y-143)<1e-6)
    let prev=tip(id,begin)
    for(let s=begin;s<launch;s+=1/60){
      const next=tip(id,s)
      assert.ok(Math.hypot(...next)<195)
      assert.ok(Math.hypot(next[0]-prev[0],next[1]-prev[1])<24)
      prev=next
    }
  }
  assert.ok(Math.abs(stageTime(launch)-50.55)<1e-8)
})

test('one burst leaves the rim on contact and fades before the duet',()=>{
  assert.equal(release,cuts.join)
  assert.ok(burstEnd<cuts.duet)
  const sectors=new Set()
  const radius=({x,y})=>Math.hypot(x,y)
  for(const p of sparks){
    assert.ok(p.delay>=0&&p.delay<.1)
    const start=trajectory(p,0),early=trajectory(p,.06),late=trajectory(p,.18)
    assert.ok(radius(start)>370&&radius(start)<410)
    // Some dust recedes in depth behind the brass. All launch outward
    // in the dial plane, and every audible star clears the rim on screen.
    assert.ok(p.x*p.vx+p.y*p.vy>0)
    if(p.star)assert.ok(radius(early)>radius(start)&&radius(late)>Math.max(410,radius(early)))
    sectors.add(Math.round(Math.atan2(start.y,start.x)*ports/(2*Math.PI)+ports)%ports)
  }
  assert.equal(sectors.size,ports)
})

// The sparks are drawn without the clip that keeps the case out of the opening.
test('no spark, tail or halo of the burst reaches the opening of the dial',()=>{
  const v=view(1920,1080);let nearest=Infinity
  for(let s=release;s<burstEnd;s+=1/120){
    const centre=21*Math.abs(Math.sin(dialCamera(v,stageTime(s)).twist))
    for(const p of sparks){
      const t=s-release-p.delay
      if(t<=0||t>=p.life)continue
      const a=trajectory(p,t),b=trajectory(p,Math.max(0,t-p.tail)),dx=b.x-a.x,dy=b.y-a.y
      const f=Math.max(0,Math.min(1,-(a.x*dx+a.y*dy)/(dx*dx+dy*dy||1)))
      nearest=Math.min(nearest,Math.hypot(a.x+f*dx,a.y+f*dy)-6*p.radius*a.z-centre-opening)
    }
  }
  assert.ok(nearest>6,'room between them: '+nearest)
})

test('the orbit leaves room for the captions right up to the flight out of the dial',()=>{
  for(const [w,h] of [[1920,1080],[1512,715],[1366,1024],[1161,1000],[1159,1000],[768,1024],[1080,1920],[390,852]]){
    const v=view(w,h)
    for(const [start,end,space] of [[36.46,42.15,.35],[43.89,49.17,.35]]){
      for(let t=start;t<end;t+=1/60){
        const {x,y,k}=dialCamera(v,t)
        const radius=525*k // outer band plus its raised edge
        if(v.portrait){
          assert.ok(y-radius>v.h*space,'orbit behind type at '+t)
          assert.ok(y+radius<v.h,'orbit below frame at '+t)
        }else{
          assert.ok(x-radius>v.w*space,'orbit behind type at '+t)
          assert.ok(x+410*k<v.w,'outer gear cropped at '+t)
        }
      }
    }
    const {x,y,k}=dialCamera(v,50.55),[u,b]=landing(v,50.55)
    assert.ok(Math.hypot(u-x,b-y-143*k)<1e-5)
  }
})

test('both swallows stay upright in the sky and in the eye, including the turn across the moon',()=>{
  for(const id of [0,1]){
    for(const [pose,start,end] of [[gesture,50.56,id?65.44:63.58],[reflex,63.48,68.84]]){
      let previous
      for(let i=0;start+i/60<end;i++){
        const t=start+i/60
        const body=bird(pose(id,t),t*11,.85)
        assert.ok(body.up[1]<-.08,'belly above the wing roots at '+t)
        if(previous)assert.ok(dot(previous,body.lateral)>.985,'wing axis snapped at '+t)
        previous=body.lateral
      }
    }
  }
})

test('both swallows lead with the beak, even on the bank toward the camera',()=>{
  for(const id of [0,1]){
    for(let i=1;i<=(id?423:353);i++){
      const t=50.58+i/30,p=gesture(id,t),q=gesture(id,t+1/30)
      const g=bird(p,t*11,.85),forward=unit(delta(position(id,t+.002),position(id,t-.002)))
      assert.ok(dot(g.forward,forward)>.99)
      assert.ok(dot(delta(g.beak,g.stern),g.forward)>0)
      assert.ok(dot(p.side,q.side)>.91)
      assert.ok(Math.abs(dot(g.lateral,g.forward))<1e-7)
      assert.ok(g.facets.every(f=>[f.a,f.b,f.d].every(v=>v[2]>0&&project(v).every(Number.isFinite))))
    }
  }
})

test('the camera tracks the near eye and the red swallow turns short of the face',()=>{
  for(const [w,h] of [[1280,720],[1366,1024],[1161,1000],[1080,1080],[750,1334],[430,932],[1080,2480]]){
    const v=view(w,h)
    for(let i=0;i<51;i++){
      const t=62.11+i/30,[x]=landing(v,t),camera=closeCamera(v,t)
      assert.ok(x<camera.x-camera.k*(camera.eyeX-138)*camera.zoom)
    }
    const {x,y,zoom}=closeCamera(v,69.31)
    assert.ok(Math.hypot(x-v.w/2,y-v.h/2)<1e-8)
    assert.ok(zoom>60)
  }
})

test('the balcony stays behind the close-up until the painting hides the whole frame',async()=>{
  const {default:sharp}=await import('sharp')
  const {data,info}=await sharp('public/riemann/joy.webp').extractChannel('alpha').raw().toBuffer({resolveWithObject:true})
  for(const [w,h] of [[2560,1080],[1920,1080],[1100,940],[940,1100],[390,844]]){
    const v=view(w,h)
    let hidden=false
    for(let t=65;t<68.4;t+=1/30){
      const {covers,x,y,eyeX,eyeY,roll,k,zoom}=closeCamera(v,t)
      if(hidden)assert.ok(covers)
      if(!covers)continue
      hidden=true
      const u=Math.cos(roll),z=Math.sin(roll)
      for(let a=0;a<=8;a++)for(let b=0;b<=8;b++){
        const dx=eyeX-353+(v.w*a/8-x)/(k*zoom)
        const dy=eyeY-555+(v.h*b/8-y)/(k*zoom)
        const ix=Math.floor(info.width*(353+u*dx+z*dy)/801)
        const iy=Math.floor(info.height*(555-z*dx+u*dy)/801)
        assert.ok(data[iy*info.width+ix]>=250,'missing background at '+t)
      }
    }
    assert.ok(hidden)
  }
})

test('the light in the reflection becomes a closed glass shell before it shatters',()=>{
  for(const [w,h] of [[1366,768],[600,950],[884,884]]){
    const v=view(w,h)
    const g=crystalCentre(v,68.4),eye=closeCamera(v,68.4)
    assert.ok(Math.hypot(g.x-eye.x,g.y-eye.y)<.1)
    const k=crystalCentre(v,70.52)
    assert.ok(k.x+k.r<w/v.q&&k.y+k.r<h/v.q)
  }
  const shared=new Map()
  const key=p=>p.map(x=>Math.round(x*1e5)).join(',')
  for(let i=0;i<facets.length;i++){
    const {p,q,r}=shard(i,shatter-.4)
    for(const [a,b] of [[p,q],[q,r],[r,p]]){
      const edge=[key(a),key(b)].sort().join(' ')
      shared.set(edge,(shared.get(edge)??0)+1)
    }
    const a=shard(i,shatter+.63)
    assert.ok(Math.abs(Math.hypot(...delta(p,q))-Math.hypot(...delta(a.p,a.q)))<1e-10)
    assert.ok(Math.hypot(...a.center)>1)
  }
  assert.ok([...shared.values()].every(n=>n===2))
})

test('one light per Lean file, and both verification waves clear every file before the certificate',()=>{
  const {xyz,seed,order}=lattice()
  assert.equal(fileCount,175187)
  assert.equal(xyz.length,3*fileCount)
  assert.ok(xyz.every(Number.isFinite))
  const start=waves(stageTime(cuts.replay)),end=waves(stageTime(cuts.certified))
  assert.equal(order.length,fileCount)
  assert.ok(order.every((n,i)=>start.reveal>n+seed[i]*17))
  assert.ok(order.every(n=>start.inbound>n&&end.inbound<n))
  assert.ok(order.every(n=>start.outbound<n&&end.outbound>n))
  const html=readFileSync('riemann.html','utf8')
  assert.ok(html.includes('175,187')&&html.includes('17,374,215')&&html.includes('https://math.mit.edu/~drew/grh/'))
  assert.ok(cues.find(([t])=>t===cuts.certified)?.[1].startsWith('November 21. “We hereby certify'))
})

test('the camera moves forward continuously from the broken glass to the rosette',()=>{
  for(const [w,h] of [[1920,1080],[1366,1024],[1030,1040],[1080,1920],[380,916]]){
    const v=view(w,h)
    let z=Infinity
    for(let time=72;time<105.6;time+=1/24){
      const a=aisle(v,time),[x,y]=a.image(0,0)
      assert.ok(a.distance>0&&a.distance<z)
      assert.ok(x>0&&x<v.w&&y>0&&y<v.h)
      if(time<96.82)assert.ok(v.portrait?y-a.r>v.h*.29:x-a.r>v.w*.37)
      z=a.distance
    }
  }
})

test('the title outlasts the dust and clears the glass before the bridge appears',()=>{
  assert.equal(inkAt(98.3),0)
  for(let t=98.85;t<103.64;t+=1/60)assert.equal(inkAt(t),1)
  assert.ok((parting-clearTitle)*30>=4)
  for(let t=clearTitle;t<105.84;t+=1/60)assert.equal(inkAt(t),0)
})

test('every light gets its own place in the verdict and the lettering stays in frame',()=>{
  const seats=new Set(Array.from({length:fileCount},(_,i)=>positionInWord(i)))
  assert.equal(seats.size,fileCount)
  for(const [w,h] of [[1920,1080],[804,360],[1366,1024],[1030,1040],[1080,1920],[380,916]]){
    const v=view(w,h)
    for(let t=97.31;t<=104.6;t+=.05){
      const {width,top,bottom}=lockup(v,t,{emWidth:4.11,emTop:.781})
      assert.ok(width<v.w*.965)
      assert.ok(top>v.h*.25&&bottom<v.h*.75)
    }
  }
})

import {PerspectiveCamera,Vector3} from 'three'
import {align} from '../src/riemann/city.ts'
import {avenues,branch,flyby,road,lightsAt,pitch,tiles,primelights,travel,level,
  crossingAt,forks,station,mainHalf,sideHalf,parapet} from '../src/riemann/causeway.ts'
import {ignition,answer as bridgeAnswer,bridgeGeometry,bridgeSections,overpass,highCrossings,rate,slide,along,terraceEdge,climb,lanternDelay} from '../src/riemann/viaduct.ts'

test('seeking during streamed construction keeps every bridge vertex, face and light cue',()=>{
  const staged=bridgeSections()
  for(let n=0;n<36;n++)assert.equal(staged.next().done,false)
  const sought=bridgeGeometry(staged),direct=bridgeGeometry()
  const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
  assert.ok(bytes(sought.index.array).equals(bytes(direct.index.array)))
  for(const [name,attribute] of Object.entries(direct.attributes)){
    assert.ok(bytes(sought.getAttribute(name).array).equals(bytes(attribute.array)),name)
  }
  sought.dispose()
  direct.dispose()
})

test('all six forks join the deck at grade and neither parapet runs through the turn',()=>{
  assert.equal(forks.length,6)
  for(const f of forks){
    const {a,route,begin,end}=f
    assert.ok(begin.along<end.along&&end.along<a.touch)
    assert.ok(end.main-begin.main>5)
    assert.equal(crossingAt(a.side,begin.main-1,begin.main),undefined)
    assert.equal(crossingAt(a.side,end.main,end.main+1),undefined)
    assert.equal(crossingAt(a.side,begin.main,end.main),f)
    for(const joint of [begin,end]){
      const across=route(joint.along,joint.u)
      const north=road(joint.main,a.side*parapet)
      assert.ok(Math.hypot(...delta(across,north))<.0001)
    }
    for(let d=0;d<end.along+1;d+=.25){
      for(const lateral of [-sideHalf,0,sideHalf]){
        const [x,y,z]=route(d,lateral)
        const {s,u}=station(x,z)
        if(Math.abs(u)<=mainHalf)assert.ok(Math.abs(y-level(s))<.001)
      }
    }
  }
})
test('every prime in the pass has a plate, the beam strikes each on time and reaches all six districts',()=>{
  assert.equal(tiles,20)
  assert.deepEqual(primelights,[2,3,5,7,11,13,17,19])
  for(let n=1;n<=tiles;n++){
    assert.equal(ignition(pitch*n),lightsAt(n))
    assert.ok(Math.abs(travel(lightsAt(n))-pitch*n)<.01)
  }
  for(const a of avenues){
    const p=branch(a)
    assert.deepEqual(p(0),road(a.at))
    assert.equal(bridgeAnswer(a,0),ignition(a.at))
    assert.equal(bridgeAnswer(a,a.touch),a.arrival)
    assert.ok(bridgeAnswer(a,a.len)<stageTime(cuts.dawn))
  }
  const b=bridgeGeometry()
  const pos=b.getAttribute('position')
  const cue=b.getAttribute('cue')
  assert.ok(pos.array.every(Number.isFinite)&&cue.array.every(Number.isFinite))
  assert.equal(pos.count,cue.count)
  assert.equal(pos.count,b.getAttribute('uv').count)
  assert.equal(pos.count,b.getAttribute('pigment').count)
  const indices=b.index.array
  assert.ok(indices instanceof Uint32Array)
  assert.equal(indices.length,6*pos.count/4)
  for(let j=0;j<indices.length;j+=6){
    const a=4*j/6
    assert.ok(indices[j]===a&&indices[j+1]===a+1&&indices[j+2]===a+2)
    assert.ok(indices[j+3]===a&&indices[j+4]===a+2&&indices[j+5]===a+3)
  }
  const on=[]
  for(let i=0;i<cue.count;i+=4){
    if(cue.getX(i)===5&&cue.getY(i)<length)on.push(+(cue.getY(i).toFixed(3)))
  }
  assert.deepEqual(on,primelights.map(n=>+lightsAt(n).toFixed(3)))
  b.dispose()
})
test('each travelling light meets a tower face in frame before the windows and spire reply',()=>{
  assert.equal(avenues.length,6)
  assert.equal(responders.length,12)
  const sizes=[[1920,1080],[1080,1920],[390,844],[960,960],[844,390],[740,622],[1280,960]]
  for(const [j,a] of avenues.entries()){
    const path=branch(a)
    const face=path(a.touch),heart=path(a.len)
    const radius=Math.hypot(...delta(face,heart))
    assert.ok(radius>11.4&&radius<11.75)
    const {lit,point}=responders[j]
    assert.equal(point[0],heart[0])
    assert.equal(point[2],heart[2])
    assert.equal(lanternDelay(face[1],face[1],point[1]),0)
    assert.equal(lit,a.arrival+lanternDelay(point[1],face[1],point[1]))
    assert.equal(lit,a.arrival+climb)
    for(let n=1;n<50;n++){
      const s=a.touch*n/50
      const ds=Math.hypot(...delta(path(s),path(s-a.touch/50)))
      const dt=bridgeAnswer(a,s)-bridgeAnswer(a,s-a.touch/50)
      assert.ok(Math.abs(ds/dt/rate(a)-1)<.005)
    }
    for(const [w,h] of sizes){
      const v=view(w,h)
      for(const [t,p] of [[a.arrival,face],[lit,point]]){
        const {x,y,z}=flyby(t,v).world(p)
        assert.ok(z>0&&x>v.w*.07&&x<v.w*.94)
        assert.ok(y>v.h*(v.portrait?.38:.25)&&y<v.h*.74)
        if(!v.portrait&&y<v.h*.33)assert.ok(x>v.w*.365)
      }
    }
  }
  for(const [j,s] of highCrossings.entries()){
    const both=responders.slice(6+j*2,8+j*2)
    assert.ok(Math.abs(along(s,slide(s,terraceEdge))-terraceEdge)<1e-6)
    for(const reply of both)assert.equal(reply.lit,slide(s,terraceEdge)+climb)
  }
  for(const r of responders)assert.ok(r.start>r.lit&&r.start<impact)
})

import {pylons,inlet,quay,bay,half,cable,terminal,collar} from '../src/riemann/harbour.ts'

test('the final arcade carries the road all the way to the city and every cable lands on a pylon',()=>{
  assert.deepEqual(road(quay),[0,17,-quay])
  assert.ok(road(1130)[0]>50&&road(1468)[0]<-40)
  for(const [i,a] of pylons.entries()){
    assert.equal(a.s,inlet+bay*i*2)
    assert.ok(a.width>half)
    for(const side of [-1,1]){
      const b=pylons[i+1]
      if(!b){
        assert.equal(a.s,quay)
        assert.ok(Math.hypot(...delta(terminal(side,1),terminal(-side,1)))<.0001)
        assert.equal(terminal(side,0)[0],a.foot(side)[0])
        continue
      }
      assert.deepEqual(cable(i,side,0),road(a.s,a.width*side,a.h*collar))
      assert.deepEqual(cable(i,side,1),road(b.s,b.width*side,b.h*collar))
      for(let j=0;j<=100;j++){
        const p=cable(i,side,j/100)
        assert.ok(p[1]>road(a.s+(b.s-a.s)*j/100)[1]+3)
      }
    }
  }
})

test('the flight preserves its heading, crosses each opening once and clears the deck',()=>{
  const v=view(1920,1080),transit=[]
  let last=flyby(104,v)
  for(let i=104*60+1;i<=144*60;i++){
    const t=i/60,shot=flyby(t,v)
    assert.ok(dot(last.dir,shot.dir)>.99988)
    assert.ok(dot(last.X,shot.X)>.99988)
    assert.ok(Math.hypot(...delta(shot.camera,last.camera))<1.04)
    assert.ok(shot.center>last.center)
    for(const span of highCrossings){
      const [x,,z]=road(span),[cx,cy,cz]=shot.camera
      const [dx,dy,dz]=overpass(span)(cx-x)
      if(Math.abs(dz-cz)>3.4)continue
      if(transit.at(-1)!==span)transit.push(span)
      assert.ok(Math.abs(dx-x)<6.1)
      assert.ok(dy-cy>14)
      assert.ok(cy-road(shot.center)[1]>3.9)
    }
    last=shot
  }
  assert.deepEqual(transit,highCrossings)
})

test('renderer and projection of lights stay aligned through the bank on phone and desktop',()=>{
  const c=new PerspectiveCamera(75,1,.2,3400)
  for(const [w,h] of [[1280,720],[430,932],[1080,1080],[720,1280],[1440,900]]){
    const v=view(w,h)
    for(let i=0;i<=144;i++){
      const t=104+40*i/144,shot=flyby(t,v)
      align(c,v,shot)
      for(const side of [-1,0,1]){
        const pt=road(shot.center+19,side*3.02,5)
        const p=new Vector3(...pt).project(c)
        const q=shot.world(pt)
        assert.ok(Math.abs(q.x-(p.x+1)*v.w/2)<.0001)
        assert.ok(Math.abs(q.y-(1-p.y)*v.h/2)<.0001)
      }
    }
  }
})

import {skimming,posture} from '../src/riemann/flight.ts'
import {energy} from '../src/riemann/viaduct.ts'
import {channel,impact,parting,source,responders} from '../src/riemann/conduct.ts'

test('the traveling ray follows the engraved plates and stays continuous as it branches',()=>{
  for(let s=-20;s<1720;s+=.239)assert.ok(Math.abs(energy(ignition(s))-s)<.00001)
  for(let n=1;n<=tiles;n++){
    for(const sign of [-1,1]){
      const p=channel(n*pitch,sign),q=road(n*pitch)
      assert.ok(sign*(p[0]-q[0])>1.94&&p[1]>q[1]+.219)
    }
  }
  assert.deepEqual(skimming(0,impact),source)
  assert.deepEqual(skimming(1,impact),source)
})

test('the returning birds lead the camera through all three arches, without flipping or clipping a wing',()=>{
  for(const [w,h] of [[1920,1080],[1024,900],[430,932]]){
    const v=view(w,h)
    for(let i=0;i<960;i++){
      const t=124.05+i/48,g=flyby(t,v)
      const a=skimming(0,t),b=skimming(1,t)
      if(t>=124.56)assert.ok(Math.hypot(...delta(a,b))>4.7)
      for(const id of [0,1]){
        assert.ok(skimming(id,t+.002)[2]<skimming(id,t-.002)[2])
        const p=posture(id,t,g)
        assert.ok(p.at[2]>9)
        assert.ok(dot(p.heading,posture(id,t-.008,g).heading)>.98)
        for(const phase of [0,Math.PI/2,3*Math.PI/2]){
          const body=bird(p,phase,.928)
          for(const [x,y,z] of [...body.wingtips,body.stern,body.beak]){
            const u=(g.x+g.f*x/z)/v.w,d=(g.y+g.f*y/z)/v.h
            assert.ok(u>0&&u<1&&d>0&&d<1)
          }
        }
      }
    }
  }
})

import {dock,ribbon} from '../src/riemann/prow.ts'

test('the bow continues out of frame while his feet, tail and scarf stay aboard',()=>{
  for(const [w,h] of [[1920,1080],[1080,1080],[430,932],[1024,768],[720,1280],[2560,1080]]){
    const v=view(w,h)
    for(let i=0;i<=280;i++){
      const t=137+i/40,d=dock(v,flyby(t,v),t)
      const xy=(u,r)=>[
        d.x+d.k*((u-447)*Math.cos(d.angle)-(r-482)*Math.sin(d.angle)),
        d.y+d.k*((u-447)*Math.sin(d.angle)+(r-482)*Math.cos(d.angle))
      ]
      assert.deepEqual(ribbon(0,t),[407,215])
      assert.ok(d.z>1)
      if(t>=139.2){
        for(const a of [518,630])assert.ok(xy(0,a)[0]<0)
        assert.ok(xy(93,365)[0]>0&&xy(665,380)[0]<v.w)
        assert.ok(xy(440,58)[1]>.22*v.h&&xy(502,486)[1]<v.h)
      }
    }
  }
})

import {glide} from '../src/riemann/fleet.ts'
import {wake,elbowTime,send,reply,toss,veins,speed,carvedTip} from '../src/riemann/filaments.ts'
import {hand,sparkOnArm} from '../src/riemann/salute.ts'
import {beacon,cast,landing as beaconArrival,signal,root as pedestal} from '../src/riemann/crown.ts'

test('gliders fly nose first, roll continuously and clear the bow',()=>{
  const v=view(1280,720)
  for(let j=0;j<5;j++)for(let i=0;i<431;i++){
    const t=136.85+i/60,g=glide(j,t),next=glide(j,t+1/60)
    assert.ok(g.heading[2]<-.694)
    assert.ok(dot(g.heading,next.heading)>.99975)
    assert.ok(dot(g.axis,next.axis)>.9996)
    assert.ok(Math.abs(dot(g.axis,g.up))<1e-6)
    const camera=flyby(t,v)
    assert.ok(Math.hypot(...delta(g.at,camera.camera))>19)
  }
})
test('the spark runs down the moving arm, leaves the lifted paw and reaches the carved tip',()=>{
  const fingertip=hand(send)
  const rest=hand(wake)
  assert.ok(fingertip[0]>rest[0]+35&&fingertip[1]<rest[1]-40)
  const lit=veins.map(v=>wake+v.delay+v.length/speed)
  assert.equal(Math.max(...lit),elbowTime)
  assert.ok(elbowTime<send&&send<cast)
  for(let i=0;i<=140;i++){
    const t=139+i/60
    assert.deepEqual(sparkOnArm(t,1),hand(t))
    assert.ok(Math.hypot(...hand(t).map((p,j)=>p-hand(t-1/60)[j]))<3.544)
  }
  assert.deepEqual(toss(0),fingertip)
  assert.deepEqual(toss(1),carvedTip)
  assert.ok(toss(.34)[1]<fingertip[1]-4.2)
  const q=soundCues()
  assert.equal(q.wake,wake)
  assert.equal(q.send,send)
  assert.equal(q.elbowTime,elbowTime)
  assert.equal(q.reply,reply)
  assert.ok(reply>q.rings.at(-1))
})
test('the last signal leaves the tip of the bow and reaches the base of the illuminated tower',()=>{
  for(const [w,h] of [[1920,1080],[1024,768],[820,1180],[390,844],[720,1280]]){
    const v=view(w,h)
    const a=flyby(cast,v),d=dock(v,a,cast)
    const [x,y]=signal(v,cast,a,0)
    assert.ok(Math.abs(Math.hypot(x-d.x,y-d.y)-Math.hypot(181,116)*d.k)<1e-6)
    const b=flyby(beaconArrival,v)
    assert.deepEqual(signal(v,beaconArrival,b,1),b.pixel(pedestal))
    const [u,l]=flyby(143,v).pixel(beacon)
    assert.ok(u>0&&u<v.w&&l>0&&l<v.h*.5)
  }
})

import {paperCity} from '../src/riemann/paperCity.ts'

test('the canvas route paints the same numbers, buildings and sky while WebGL is unavailable',()=>{
  const blank={width:1600,height:900}
  const art={keys:blank,olympus:blank,alba:blank},plate={}
  const attempt=(w,h,t)=>{
    const v=view(w,h),g=flyby(t,v),painted=new Set()
    let draws=0
    const noop=(...args)=>assert.ok(args.every(x=>typeof x!=='number'||Number.isFinite(x)))
    const c=new Proxy({
      createLinearGradient(){return {addColorStop:noop}},
      drawImage(source,...args){
        noop(...args)
        if(source===plate)painted.add(Math.floor(args[0]/216)+5*Math.floor(args[1]/216)+1)
        draws++
      },
      fill(){draws++}
    },{get:(obj,x)=>obj[x]??noop})
    paperCity(c,v,t,g,art,plate)
    assert.ok(draws>4)
    return painted
  }
  const mock=globalThis.Path2D
  try{
    globalThis.Path2D=class{moveTo(){} lineTo(){} closePath(){}}
    for(const [w,h] of [[1280,720],[390,844]]){
      for(const n of primelights)assert.ok(attempt(w,h,lightsAt(n)).has(n))
      for(const t of [114,119,123.75,127.6,128.36,132.74,135.7,139.7,143.9])attempt(w,h,t)
    }
  }finally{
    if(mock)globalThis.Path2D=mock
    else delete globalThis.Path2D
  }
})

import {glassScore,soundCues} from '../tools/riemann-cues.mjs'
import {wingCycle} from '../src/riemann/choreography.ts'
import {cycle} from '../src/riemann/flight.ts'

test('the sound stage follows the dials, each light and the paper wings',()=>{
  const sound=soundCues(),v=view(1920,1080)
  assert.ok(Math.abs(dialCamera(v,sound.turn).twist-Math.PI/2)<.00001)
  assert.equal(stop(sound.shut),0)
  assert.deepEqual(lineY,lights.map(l=>(l.y-glass.y)*174/glass.ry))
  assert.equal(beacons.length,7)
  for(const [j,t] of sound.meridian.entries()){
    assert.ok(Math.abs(needleY(t)-beacons[j])<.0001)
    assert.equal(revealYear(t),0)
  }
  assert.equal(sound.meridian.at(-1),readEnd)
  assert.equal(revealYear(sound.years.at(-1)),1)
  assert.deepEqual(sound.threads.map(t=>t.start),[begin,answer])
  assert.equal(sound.release,cuts.join)
  const stars=sparks.filter(p=>p.star)
  assert.equal(sound.starlight.length,stars.length)
  for(const [i,p] of stars.entries()){
    const {at,pan,weight}=sound.starlight[i]
    const t=at-p.delay
    assert.ok(t>=0&&t<p.life&&weight>0)
    const {x,y}=trajectory(p,t)
    assert.ok(Math.hypot(x,y)>=410)
    assert.equal(Math.sign(pan),Math.sign(x))
  }
  for(const [id,{start,pan}] of sound.threads.entries()){
    assert.ok(pan.length>=60*(release-start))
    for(const [i,pos] of pan.entries()){
      const [x]=tip(id,start+i/(pan.length-1)*(release-start))
      assert.equal(pos,x/257)
    }
  }
  assert.equal(sound.shatter,shatter)
  assert.equal(sound.impact,impact)
  assert.equal(sound.cast,cast)
  assert.equal(sound.landing,beaconArrival)
  assert.ok(sound.rings.every((t,i)=>t>(sound.rings[i-1]??beaconArrival)&&t<142.66))
  assert.equal(sound.years.length,years)
  for(const [i,t] of sound.years.entries()){
    assert.equal(illuminated(t-.00001,years),i)
    assert.equal(illuminated(t,years),i+1)
  }
  for(const [list,fn] of [[sound.duet,wingCycle],[sound.chase,cycle]]){
    assert.ok(list.length>32)
    for(const {t,id,z,pan} of list){
      assert.ok(Math.abs(fn(id,t)/(2*Math.PI)%1-.55)<.00001)
      assert.ok(z>0&&Math.abs(pan)<1)
    }
  }
  assert.deepEqual(sound.primes,primelights.map(n=>({n,t:lightsAt(n)})))
  assert.deepEqual(sound.forks,avenues.map((a,j)=>({
    start:bridgeAnswer(a,0),end:bridgeAnswer(a,a.touch),top:responders[j].lit,side:a.side
  })))
  assert.deepEqual(sound.crossings,highCrossings.map(s=>({start:slide(s,0),end:slide(s,terraceEdge)})))
  assert.deepEqual(sound.echoes,responders.map(r=>({start:r.start,side:Math.sign(r.point[0])})))
  for(const [i,t] of sound.arches.entries()){
    const [x,,z]=flyby(t,v).camera
    const s=highCrossings[i]
    assert.ok(Math.abs(z-overpass(s)(x-road(s)[0])[2])<.0002)
  }
})

test('each file sounds on the frame the light reaches it, on all three passes',()=>{
  const score=glassScore(),{order,seed,xyz,heat}=lattice()
  assert.equal(score.length,fileCount*7)
  for(let i=0;i<fileCount;i++){
    const j=i*7
    assert.ok(Math.abs(waves(score[j]).reveal-order[i]-seed[i]*17)<.0001)
    assert.ok(Math.abs(waves(score[j+1]).outbound-order[i])<.0001)
    assert.ok(Math.abs(waves(score[j+2]).inbound-order[i])<.0001)
    assert.equal(score[j+3],xyz[i*3])
    assert.equal(score[j+4],xyz[i*3+1])
    assert.equal(score[j+5],heat[i])
    assert.equal(score[j+6],seed[i])
  }
})

import {finial,shed,ember} from '../src/riemann/highair.ts'
import {catchLight,releaseLight,unfolding,clockwork} from '../src/riemann/orrery.ts'
import {stage} from '../src/riemann/choreography.ts'

test('a light leaves the first swallow, strikes the rotating model and meets the second bird on the return',()=>{
  const q=soundCues()
  assert.equal(q.catchLight,catchLight)
  assert.equal(q.releaseLight,releaseLight)
  for(const [w,h] of [[1920,1080],[1080,1920],[390,844],[960,960],[844,390]]){
    const v=view(w,h)
    const [x,y]=ember(v,shed)
    const [u,b]=project(position(0,shed))
    const f=stage(v,shed)
    assert.ok(Math.hypot(x-f.x-u*f.s,y-f.y-b*f.s)<.001)
    const [x1,y1]=ember(v,catchLight),target=finial(v,catchLight)
    assert.ok(Math.hypot(target.x-x1,target.y-y1)<.001)
    const [redX,redY]=landing(v,releaseLight),pivot=finial(v,releaseLight)
    assert.ok(Math.hypot(redX-pivot.x,redY-pivot.y)<pivot.k*110)
  }
  assert.equal(unfolding(catchLight).bloom,0)
  assert.equal(unfolding(releaseLight).bloom,1)
  for(let i=0;i<3;i++){
    let near=false,far=false
    for(let t=catchLight+.9;t<releaseLight+.5;t+=.02){
      const {here,size}=clockwork(t,i)
      near||=here.z<0
      far||=here.z>0
      assert.ok(size>1&&Number.isFinite(here.x+here.y))
    }
    assert.ok(near&&far)
  }
})

function copyAt(t,w,h,fromBell=false){
  const stack=[],words=[],rows=[]
  let shade=0
  const c={
    globalAlpha:1,
    save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},
    scale(x,y){assert.ok(x>0&&y>0)},
    createRadialGradient(x,y,r,u,v,end){
      assert.ok([x,y,r,u,v,end].every(Number.isFinite)&&r>=0&&end>r)
      return {addColorStop(){}}
    },
    createLinearGradient(){return {addColorStop(){}}},
    fillRect(){shade+=this.globalAlpha*(1-shade)},
    measureText(line){return {width:line.length*.53*parseFloat(this.font.split(' ')[1])}},
    fillText(word,x,y){
      if(this.globalAlpha<=.005)return
      words.push(word)
      rows.push({word,y,size:parseFloat(this.font.split(' ')[1])})
    }
  }
  captions(c,view(w,h),t,fromBell)
  assert.equal(stack.length,0)
  return {shade,rows,words:words.join(' ')}
}

test('Thorne’s reaction has space between the quote, byline and callback to the pub',()=>{
  for(const [w,h] of [[1920,1080],[1161,1000],[982,982],[390,844]]){
    const {rows}=copyAt(cuts.question+2.5,w,h)
    assert.match(rows[1].word,/Jack Thorne/)
    assert.match(rows[2].word,/night before/)
    for(let i=1;i<rows.length;i++){
      const prev=rows[i-1],row=rows[i]
      assert.ok(row.y-.83*row.size>prev.y+.2*prev.size,row.word+' too close to '+prev.word)
    }
  }
})

test('each headline has identical words on a phone and leaves a beat before the next',()=>{
  let prior='',pause=0,headlines=0
  for(let n=0;n<length*30;n++){
    const t=n/30
    const desktop=copyAt(t,1920,1080)
    const {shade}=desktop
    // The speaker stays on screen through the breath between sentences.
    const words=desktop.words.replace(/^On the full Riemann hypothesis ?/,'')
    const phone=copyAt(t,390,844)
    assert.equal(desktop.words,phone.words,'mismatched copy at '+t)
    assert.equal(shade,phone.shade)
    if(stageTime(t)>=36.3&&stageTime(t)<96.82)assert.ok(shade>=.875,'shadow blink at '+t)
    if(!words){pause++;continue}
    if(prior&&!words.startsWith(prior)&&!prior.startsWith(words)){
      assert.ok(pause>=12,'missing hold before '+words)
      headlines++
    }
    prior=words;pause=0
  }
  assert.equal(headlines,16)
})
test('reduced motion keeps Skunky in frame for the catch and waits for each second line',()=>{
  assert.ok(stageTime(stillTime(cuts.crossing-1.4))>32.4&&stageTime(stillTime(cuts.crossing-1.4))<33.49)
  assert.ok(stageTime(stillTime(cuts.years+1))<readEnd&&stageTime(stillTime(cuts.years+4))>readEnd)
  for(const [before,after,copy] of [
    [26.5,27.8,'Who knows?'],[answer-.2,answer+.55,'with Claude.'],
    [cuts.duet+2,cuts.duet+3.1,'Claude pulled ahead.'],
    [cuts.loom+2,cuts.loom+5,'175,187'],[cuts.primes+2,cuts.primes+4,'margin of error'],
    [cuts.corollaries+2,cuts.corollaries+5,'that assumption']
  ]){
    for(const [w,h] of [[1920,1080],[390,844]]){
      assert.ok(!copyAt(stillTime(before),w,h).words.includes(copy),copy)
      assert.ok(copyAt(stillTime(after),w,h).words.includes(copy),copy)
    }
  }
  assert.ok(stillTime(length)>length-1.3)
})

test('the central measurements retain their meaning and chronology in the film',()=>{
  const copy=t=>copyAt(stillTime(t),1280,720).words
  assert.match(copy(cuts.years),/He thought they all lined up/)
  assert.ok(copy(cuts.primes).startsWith(primelights.length+' of the first '+tiles+' numbers are prime.'))
  assert.match(copy(cuts.numberphile+4),/beyond current AI is needed/)
  assert.match(copy(edit.switchOff-.1),/maybe .* in 2050 or something .* Who knows/)
  assert.match(copy(cuts.quasi),/quasi-Riemann hypothesis/)
  assert.match(copy(cuts.ideas),/Anthropic mathematician Levent Alpöge spent six weeks/)
  assert.equal(copy(answer+.5),cues.find(([t])=>t===cuts.ideas)[1])
  const days=(Date.UTC(2026,10,20)-Date.UTC(2026,9,15))/86400000
  assert.deepEqual(cues.filter(([,line])=>line.includes('36 days')),[[cuts.later,days+' days later…']])
  assert.equal(copy(cuts.duet),'He combined two ideas from a simpler problem.')
  assert.equal(copy(cuts.duet+3.1),copy(cuts.duet)+' Then Claude pulled ahead.')
  assert.match(copy(cuts.loom+4),/17 million lines\. One light for each of the 175,187 files/)
  const numbers=readFileSync('riemann.html','utf8').match(/([\d,]+) lines, including ([\d,]+) lines of code and ([\d,]+) blank lines/)
  assert.ok(numbers)
  const [total,code,blank]=numbers.slice(1).map(s=>Number(s.replaceAll(',','')))
  assert.equal(total,17374215)
  assert.equal(code+blank,total)
  assert.ok(code<17_000_000)
})

import {Plates} from '../src/riemann/art.ts'
import {windowGlass,clearGlass} from '../src/riemann/rosette.ts'

test('the player releases the temporary paintings after a jump and never resizes source art',()=>{
  const source={gallery:{width:2352,height:1323},orbits:{width:2410,height:1033},snug:{width:2240,height:1260}}
  const previous=globalThis.document
  const panes=[]
  try{
    globalThis.document={createElement:tag=>{
      assert.equal(tag,'canvas')
      const canvas={getContext(){return {canvas,drawImage:img=>panes.push(img)}}}
      return canvas
    }}
    const plates=new Plates(source)
    plates.retain(16,'snug')
    const room=plates.art.snug
    assert.notEqual(room,source.snug)
    assert.equal(room.width,source.snug.width)
    plates.release(15.99)
    assert.equal(plates.art.snug,room)
    plates.release(16)
    assert.equal(plates.art.snug,source.snug)
    assert.equal(room.width,1)
    plates.retain(16,'snug')
    const replay=plates.art.snug
    assert.notEqual(room,replay)
    assert.equal(replay.width,source.snug.width)
    plates.retain(16,'snug')
    assert.equal(replay,plates.art.snug)
    plates.retain(35,'gallery')
    plates.retain(53,'orbits')
    plates.release(42)
    assert.equal(plates.art.gallery,source.gallery)
    assert.notEqual(plates.art.orbits,source.orbits)
    plates.release(Infinity)
    assert.equal(plates.art.orbits,source.orbits)
    assert.equal(replay.width,1)
    assert.deepEqual(panes,[source.snug,source.snug,source.gallery,source.orbits])
    assert.equal(source.orbits.width,2410)
    const original={width:1830,height:1830}
    const cache=windowGlass(original)
    assert.deepEqual(cache.map(p=>p.width),[1830,915,458,229,115,58])
    assert.equal(windowGlass(original),cache)
    assert.equal(panes.filter(p=>p===original).length,1)
    clearGlass(original)
    assert.ok(cache.every(p=>p.width===1))
    assert.notEqual(windowGlass(original),cache)
    assert.equal(original.width,1830)
  }finally{
    if(previous===undefined)delete globalThis.document
    else globalThis.document=previous
  }
})

import {leave,receive,palm,beam} from '../src/riemann/catch.ts'
import {contact} from '../src/october/shutters.ts'

test('the light clears the shutter shoes and meets both open paws before the rails close',()=>{
  assert.ok(leave<receive&&receive<stageTime(cuts.crossing))
  for(const [w,h] of [[1920,1080],[844,390],[900,900],[430,932],[1080,1920]]){
    const v=view(w,h)
    for(let n=0;n<=90;n++){
      const t=leave+(receive-leave)*n/90
      const {feet,y,r,actor,settle}=focus(v,t)
      const k=v.h*.000364*actor,world=feet+87*k*(1-settle)
      const b=stop(t),rim=r/glass.rx
      for(const i of [0,1]){
        const shoe=[(i?1:-1)*b*rim/k,(y-world+(contact(b)-14)*rim)/k]
        const tip=palm(i,t)
        const start=beam(i,t,shoe,0)
        const end=beam(i,t,shoe,1)
        assert.deepEqual(start,shoe)
        assert.ok(Math.hypot(end[0]-tip[0],end[1]-tip[1])<1e-6)
        assert.ok(end[1]>start[1]&&start[0]*end[0]>0)
        const [x,dy]=beam(i,t,shoe,n/90)
        const yy=world+dy*k
        assert.ok(Math.abs(k*x)<v.w*.5&&yy>0&&yy<v.h)
        assert.ok((i?x:-x)>96)
      }
    }
  }
})

test('the dial is open in the middle, so the only stars in it are the still ones behind',t=>{
  const prev={Path2D:globalThis.Path2D,document:globalThis.document}
  clearDials()
  t.after(()=>{
    for(const [key,value] of Object.entries(prev)){
      if(value===undefined)delete globalThis[key]
      else globalThis[key]=value
    }
  })
  globalThis.Path2D=class{
    ellipses=[]
    ellipse(x,y,rx,ry){this.ellipses.push([x,y,rx,ry])}
    moveTo(){}lineTo(){}closePath(){}rect(){}arc(){}
  }
  const gradient=()=>({addColorStop(){}}),images=[]
  const surface=()=>{
    const cuts=[],state={globalAlpha:1,globalCompositeOperation:'source-over'},stack=[]
    const canvas={width:0,height:0,cuts}
    return new Proxy(state,{
      get:(o,k)=>k==='canvas'?canvas:k in o?o[k]:{
        save:()=>stack.push({...state}),restore:()=>Object.assign(state,stack.pop()),
        fill:q=>{if(state.globalCompositeOperation==='destination-out')cuts.push(...q.ellipses)},
        drawImage:im=>images.push(im),createLinearGradient:gradient,createRadialGradient:gradient,
        measureText:()=>({width:10}),
      }[k]??(()=>{}),
      set:(o,k,v)=>{o[k]=v;return true}
    })
  }
  globalThis.document={createElement:()=>{const c=surface();return {...c.canvas,cuts:c.canvas.cuts,getContext:()=>c}}}
  const art={sidereal:'sky',orbits:'brass'}
  for(const [w,h] of [[1600,900],[390,844]])for(let at=34.1;at<52.8;at+=.1)clock(surface(),view(w,h),at,art)
  assert.ok(images.includes('brass')&&!images.includes('sky'))
  const faces=new Set(images.filter(im=>im?.cuts?.length))
  assert.equal(faces.size,2)
  for(const {cuts} of faces)assert.deepEqual(cuts,[[0,0,opening,opening]])
  // The type and the meridian map fit in the opening with room round them.
  assert.ok(opening>180&&opening<208)
})

test('On an upright screen the camera goes into his eye evenly and leaves him his laugh',()=>{
  for(const size of [[1080,1920],[720,1280],[1170,2532],[1668,2388]]){
    const v=view(...size)
    if(!v.portrait)continue
    const speed=t=>Math.log(closeCamera(v,t+.01).zoom/closeCamera(v,t-.01).zoom)/.02
    for(let t=62;t<67.4;t+=1/30){
      assert.ok(speed(t)>0&&speed(t)<.66,`${size} ${t} ${speed(t)}`)
      assert.ok(Math.abs(speed(t+1/30)-speed(t))<.03,`${size} ${t}`)
    }
    // His other eye, 180 to the left of this one, is still there as the line comes up.
    const g=closeCamera(v,64.6)
    assert.ok(g.x-180*g.k*g.zoom>0,`${size} ${g.x-180*g.k*g.zoom}`)
  }
  // The dive on into the reflection is the same in every shape.
  for(let t=67.52;t<69.8;t+=.1)assert.equal(closeCamera(view(1080,1920),t).zoom,closeCamera(view(1920,1080),t).zoom)
})
