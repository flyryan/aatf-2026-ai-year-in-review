import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stageAt} from '../src/october/timing.ts'
import {conjunction,flight,moon,moonPhase} from '../src/october/moon.ts'
import {span,bound,axis,aperture,shutterTime,closing,remaining,reach} from '../src/october/observatory.ts'
import {numbers,primes,reaches,lamp,setting} from '../src/october/measure.ts'
import {at} from '../src/september/stage.ts'
import {review,recall,folder,strike,revise,coverTurn,returnCue,handStamp} from '../src/october/recall.ts'
import {glass,contact,lights} from '../src/october/shutters.ts'

test('a light visits 1 through 9 and leaves only the primes illuminated before the shutters close',()=>{
  assert.deepEqual(numbers,[1,2,3,4,5,6,7,8,9])
  assert.deepEqual(primes,[2,3,5,7])
  for(const n of numbers){
    const t=reaches(n)
    const [x,y]=lamp(t)
    const {p:[a,b],lit,show}=setting(n,t)
    assert.ok(show>.97&&Math.abs(a*y-x*b)<1e-8&&Math.hypot(x-a,y-b)<37)
    assert.ok(lit<.62&&setting(n,t-.16).lit===0)
    assert.equal(setting(n,85.4).lit,primes.includes(n)?1:0)
    assert.equal(setting(n,87.31).show,primes.includes(n)?1:0)
    assert.equal(setting(n,88.8).show,0)
  }
})

test('both glass curtains slide on the ellipse and the plotted points stay on the guide',()=>{
  for(let i=0;i<=216;i++){
    const b=bound(22.94+i/60)
    const y=contact(b)
    assert.ok(Math.abs((b/glass.rx)**2+(y/glass.ry)**2-1)<1e-7)
  }
  assert.ok(lights.length)
  for(const {x,y} of lights){
    assert.equal(x,glass.x)
    assert.ok(Math.abs(y-glass.y)<glass.ry)
  }
})

test('both edges close by one eighth and hold through the start of the return to the desk',()=>{
  assert.equal(bound(22.98),span/2)
  let last=span/2
  for(let i=0;i<109;i++){
    const b=bound(22.99+i/30)
    assert.ok(b<=last&&b>=3*span/8)
    last=b
  }
  for(const t of [26.49,29,stageAt.withdrawal,stageAt.withdrawal+.78])assert.equal(bound(t),span*3/8)
  for(const [w,h] of [[320,770],[390,844],[840,868],[1024,576],[2000,700]]){
    for(const t of [82,90,96,stageAt.withdrawal]){
      const [x,y]=axis(w,h,t)
      assert.ok(x>w*.4&&x<w*.81&&y>h*.28&&y<h*.71)
    }
  }
})
test('three different papers return to the left of the open 003 folder on their own cues',()=>{
  assert.ok(strike[1]<revise[0]&&revise[1]<returnCue(0).ink)
  let previous=0
  for(let i=0;i<3;i++){
    const {ink,seal,fall,arrive}=returnCue(i)
    assert.ok(ink<seal&&seal<fall&&previous<fall&&fall<arrive)
    assert.equal(recall(i,fall).p,0)
    previous=arrive
    const release=seal+.06
    assert.equal(recall(i,release).sign,1)
    assert.ok(recall(i,release).y<401)
    const copy=recall(i,arrive)
    assert.equal(copy.p,1)
    assert.ok(copy.x<317&&copy.x>275)
    assert.ok(copy.y>644&&copy.y<663)
    assert.equal(copy.x,recall(i,106).x)
  }
  assert.ok(previous<coverTurn[0]&&coverTurn[0]<coverTurn[1]&&coverTurn[1]<107)
})

test('the withdrawn papers lie flat inside the red folder from their landing to the end of the shot',()=>{
  const {spine,right:[a,b],near:[d,e],width,depth,thick}=folder,area=a*e-b*d
  // Back from the picture to the folder: along its width and along its spine.
  const place=(x,y)=>[(x*e-y*d)/area,(y*a-x*b)/area]
  for(let i=0;i<3;i++)for(let t=returnCue(i).arrive;t<=107.8;t+=1/60){
    const {x,y,theta,slant,height,scale,curl}=recall(i,t),cos=Math.cos(theta),sin=Math.sin(theta)
    const step=(u,v)=>{const X=scale*u+slant*v,Y=height*scale*v;return [X*cos-Y*sin,X*sin+Y*cos]}
    assert.ok(Math.abs(curl)<1e-9)
    for(const [u,v] of [[-82,-114],[82,-114],[82,114],[-82,114]]){
      const [X,Y]=step(u,v)
      const [m,n]=place(x+X-spine[0],y+Y-spine[1]),[over]=place(x+X-spine[0],y+Y-spine[1]+thick)
      const where=[i,t.toFixed(2),m.toFixed(1),n.toFixed(1)].join(' ')
      assert.ok(m>1.5&&m<width-3&&n>3&&n<depth-.5,where)
      // Its thickness raises the cover, which still reaches past the paper on both sides.
      assert.ok(over>3&&over<width-1,where)
    }
    // Square to the folder and in its perspective, but for a hair's turn on the pile.
    const [p,q]=place(...step(1,0)),[r,s]=place(...step(0,1))
    assert.ok(Math.abs(q)<.013&&Math.abs(r)<.013&&Math.abs(p-1)<.001&&Math.abs(s-1)<.001)
  }
})

test('the closed red folder and the open 003 manuscript can be read side by side',()=>{
  for(const [w,h] of [[320,740],[390,844],[810,930],[960,810],[1920,1080],[2060,768]]){
    for(let t=coverTurn[1];t<=106.22;t+=1/60){
      const frame=review(w,h,t)
      const [left,base]=at(frame,183,668)
      const [right,top]=at(frame,673,594)
      assert.ok(left>0&&right<w)
      assert.ok(base<h*.92&&top>h*.36)
    }
  }
})

test('the camera moves through the glass into the withdrawal without a hold or jump',()=>{
  for(const [w,h] of [[390,844],[1080,1080],[1920,1080]]){
    let last=aperture(w,h,stageAt.withdrawal-.8).width
    for(let frame=-47;frame<=46;frame++){
      const width=aperture(w,h,stageAt.withdrawal+frame/60).width
      assert.ok(width<last&&width>.995*last)
      last=width
    }
  }
})
test('the orbiting sparks meet the same positions the shutters light, in both shots',()=>{
  assert.equal(moonPhase(78).rise,1)
  assert.equal(moonPhase(82).eclipse,1)
  assert.equal(shutterTime(84),22.99)
  assert.equal(shutterTime(closing),26.49)
  assert.ok(bound(shutterTime(89))>bound(shutterTime(closing))+span/16)
  assert.ok(closing>89&&closing<remaining)
  assert.equal(reach(closing),0)
  for(let t=closing;t<=97;t+=1/60){
    assert.equal(bound(shutterTime(t)),3*span/8)
    assert.ok(reach(t)<=3*span/8&&reach(t)<=reach(t+.001))
  }
  assert.equal(reach(remaining+1.04),3*span/8)
  assert.equal(shutterTime(stageAt.withdrawal),30)
  for(const [i,star] of lights.entries()){
    const target=flight(i,82.68)
    assert.equal(target.u,0)
    assert.ok(Math.abs(target.b+glass.y-star.y)<1e-8)
    const l=flight(i,82-.001),r=flight(i,82+.001)
    assert.ok(Math.hypot(l.u-r.u,l.b-r.b)<1.8)
  }
  for(let t=82;t<98.77;t+=1/60)assert.ok(shutterTime(t)<shutterTime(t+.001))
})

test('one rubber stamp presses each withdrawn paper at its cue and is clear before they fall',()=>{
  const seals=[0,1,2].map(i=>returnCue(i).seal)
  assert.equal(handStamp(seals[0]-.7),undefined)
  for(const [i,seal] of seals.entries()){
    const press=handStamp(seal),page=recall(i,seal)
    assert.ok(press.lift<1e-6)
    assert.ok(Math.hypot(press.x-page.x,press.y-page.y)<26)
    // The mark appears while the rubber still covers it.
    assert.ok(recall(i,seal-.03).sign===0&&recall(i,seal).sign===1)
    if(i<2)assert.ok(handStamp((seal+seals[i+1])/2).lift>.4)
  }
  assert.equal(handStamp(seals[2]+.7),undefined)
  assert.ok(seals[2]+.7<returnCue(2).fall)
})

test('the eclipse covers the bright rim of the Moon, so no ring is left round the dark side',t=>{
  const before=globalThis.Path2D
  t.after(()=>{if(before)globalThis.Path2D=before;else delete globalThis.Path2D})
  globalThis.Path2D=class{
    arcs=[]
    arc(x,y,r){this.arcs.push([x,y,r])}
    moveTo(){}lineTo(){}rect(){}ellipse(){}closePath(){}quadraticCurveTo(){}bezierCurveTo(){}
  }
  for(let at=78.9;at<=82.06;at+=1/30){
    const {r,eclipse}=moonPhase(at)
    const marks=[],gradient={addColorStop(){}}
    const c=new Proxy({globalAlpha:1},{
      get:(o,k)=>k in o?o[k]:(...a)=>{
        if(k==='stroke'&&a[0]?.arcs.some(q=>q[2]===r))marks.push('rim')
        if(k==='fillRect'&&a[2]===2*r)marks.push('shadow')
        return gradient
      },set:()=>true})
    moon(c,{luna:{}},at)
    if(!marks.length)assert.ok(at>conjunction)
    else if(eclipse>0)assert.deepEqual(marks,['rim','rim','shadow'],'at '+at)
  }
})
