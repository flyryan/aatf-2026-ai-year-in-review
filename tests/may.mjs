import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
import {may,starts,length,steps,stepAt,fold,command,strikes,enter,typedAt,rowsAt,linkAt,trials,powerOn,proofs} from '../src/may/timing.ts'
import {news,descriptions} from '../src/may/copy.ts'
import {edges,pins,unitPairs,tiltAt,spacing,mx,my,yaw,slant,placement} from '../src/may/pins.ts'
import {arm,lower,upper,span,tool,strip} from '../src/may/folding.ts'
import {barFoot,barTop,crest,lipOfSlot,paperFeed,paperPoint,printer,slot} from '../src/may/wire.ts'
import {workbenchFrame} from '../src/may/desk.ts'
import {arms,keyboard,keysInUse,position,weight} from '../src/may/keyboard.ts'
import {framing} from '../src/may/typingFrame.ts'
import {ring} from '../src/may/field.ts'
import {squareGrid,projected,count} from '../src/may/pairs.ts'
import {beats,plan,released,tally} from '../src/may/pairing.ts'
import {trialCount,deskFrame} from '../src/may/dispatch.ts'
import {again,agentCount,jobs,bootFrame} from '../src/may/boot.ts'
import {proofCount,results,sequences,sequenceCount,stars,starPath} from '../src/may/nexus.ts'
import {banks,contact,progress,panel,target} from '../src/may/racks.ts'
import {layoutAt} from '../src/may/colossus.ts'
import {geometry} from '../src/april/flightPaper.ts'
import {wingPose} from '../src/may/hall.ts'
import {april} from '../src/april/timing.ts'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b)
const read=file=>readFileSync(file,'utf8')
test('May adds 12 dated scenes and 23 supporting reports to the approved April cut',()=>{
  const chapter=JSON.parse(read('research/outline/05.json'))
  const sections=[chapter,...chapter.beats].filter(s=>s.film).sort((a,b)=>a.film.order-b.film.order)
  const refs=['primitive-paper','molmoact2','w32','gtig-may','cooling-tower','antigravity-os','m44','s24','nexus-preprint','glasswing-update','w36','m45']
  assert.deepEqual(sections.map(s=>s.refs[0]),refs)
  assert.deepEqual(sections.map(s=>s.film.seconds),[9,10,8,11,11,11,11,25,10,10,7,13])
  assert.equal(may.start,april.end)
  assert.equal(length,374)
  assert.equal(chapter.seconds,may.end)
  let spent=0
  for(const [i,s] of sections.entries()){
    assert.equal(starts[i],spent)
    assert.ok(news.some(n=>n.at===spent))
    spent+=s.film.seconds
  }
  assert.equal(spent,136)
  assert.deepEqual(descriptions.map(d=>d[0]),news.map(n=>may.start+n.at))
  const html=read('may.html').split('data-sources="238"')[1].split('</dialog>')[0]
  assert.deepEqual(Array.from(html.matchAll(/<section id="story-([^"]+)"/g),m=>m[1]),refs)
  const jumps=Array.from(html.matchAll(/data-jump="(\d+)"[^>]+>.*?May (\d+)<\/button>/g))
  assert.deepEqual(jumps.map(m=>+m[1]),starts.map(t=>t+may.start))
  assert.deepEqual(jumps.map(m=>+m[2]),[1,5,6,11,13,19,19,20,21,22,28,28])
  assert.equal((html.match(/<details>/g)||[]).length,23)
  for(const label of ['May 12 · News','May 12 · Social','UK AI Security Institute','How Google built the prototype','AlphaProof Nexus preprint'])assert.ok(html.includes(label),label)
  assert.equal((html.match(/arxiv.org\/abs\/2605\.20579/g)||[]).length,1)
  assert.match(html,/allenai.org\/blog\/molmoact2/)
  assert.match(html,/14c63373b151/)
  assert.match(html,/May 14 merge/)
  assert.match(html,/exact maximum remains open/)
  assert.match(html,/six pins illustrate the question/)
  assert.match(html,/how much each family actually paid/)
  assert.match(descriptions.at(-1)[1],/before the public preview/)
})

test('The paper, robot arms, light switches and rods stay on the recorded cues',()=>{
  for(let i=1;i<steps.length;i++)assert.equal(steps[i-1]%steps[i],0)
  near(stepAt(0),2.5);near(stepAt(4),4.7)
  near(may.fold+fold.pinch,12);near(may.fold+fold.land,15.94)
  near(may.colossus+rowsAt(0),19.75);near(may.colossus+rowsAt(3),24.25)
  near(may.compass+linkAt(0),77.4);near(may.compass+linkAt(6),78.96)
  near(may.compass+linkAt(7),82.50);near(may.compass+linkAt(8),82.82)
  assert.ok(may.compass+linkAt(6)<may.tilt && may.lock<may.compass+linkAt(7))
})

test('The left compass leg stays on D as the right leg rotates onto E',()=>{
  const project=([x,y])=>[
    mx+spacing*(x*Math.cos(yaw)-y*Math.sin(yaw)),
    my-1+spacing*slant*(x*Math.sin(yaw)+y*Math.cos(yaw))
  ]
  const [dx,dy]=project(pins(0)[3]),[ex,ey]=project(pins(0)[4])
  for(let i=0;i<=153;i++){
    const {angle,span,x,y}=placement(2.36+i/100)
    const c=Math.cos(angle),s=Math.sin(angle)
    near(x-span*c/2-135*s,dx)
    near(y-span*s/2+135*c,dy)
    if(i>=102){
      near(x+span*c/2-135*s,ex)
      near(y+span*s/2+135*c,ey)
    }
  }
})

test('Every slider stop preserves seven unit links and exactly 30° adds both diagonals',()=>{
  for(let i=0;i<=300;i++){
    const points=pins(i/10)
    const count=i===300?9:7
    assert.equal(unitPairs(points),count)
    for(const [j,[u,v]] of edges.entries()){
      const dx=points[u][0]-points[v][0],dy=points[u][1]-points[v][1]
      if(j<count)near(Math.hypot(dx,dy),1)
      else assert.ok(Math.hypot(dx,dy)>1)
    }
  }
  assert.equal(tiltAt(may.tilt-may.compass),0)
  near(tiltAt((may.tilt+may.lock)/2-may.compass),15)
  assert.equal(tiltAt(may.lock-may.compass),30)
})

test('The square lattice draws all 16 distinct points on the circle',()=>{
  const all=[]
  for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++)if(i*i+j*j===65)all.push([i,j])
  assert.equal(ring.length,16)
  assert.deepEqual([...ring].sort(),all.sort())
})

test('The Glasswing butterfly keeps its back to the camera with four rigid wings',()=>{
  const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0)
  const unit=(a,b,c)=>{
    for(const dir of [a,b,c])near(Math.hypot(...dir),1)
    near(dot(a,b),0);near(dot(b,c),0);near(dot(c,a),0)
  }
  for(let i=-49;i<=639;i++){
    const f=wingPose(i/60)
    assert.ok(f.axis[2]>0 && f.normal[2]>0)
    unit(f.base,f.axis,f.normal)
    for(const side of [-1,1])for(const hind of [true,false]){
      const g=f.plane(side,hind)
      unit(g.along,g.axis,g.normal)
    }
  }
})

test('Wing trails touch each bank before its lights open from the aisle entrance to the back',()=>{
  for(const k of banks.keys()){
    const far=k%4>=2,lane=far?k-2:k
    if(far)assert.ok(contact(k-2,1,0)<contact(k,0))
    for(let i=0;i<=100;i++){
      const u=i/100,t=contact(k,u),tip=target(lane,t),v=k%2?.72:.48
      const light=panel(k,u,v)
      near(tip.x,light.x);near(tip.y,light.y)
      assert.ok(tip.start<t)
      near(progress(k,t,v),u)
      assert.ok(progress(k,t,0)<=u+.000001)
      assert.ok(progress(k,t,1)<=u+.000001)
      if(i)assert.ok(t>contact(k,u-.01))
    }
    assert.ok(contact(k,1,0)<9)
  }
})

test('The folded plane and its shadow clear the arriving newspaper',()=>{
  const view={w:1000,h:562.5,scale:1000,focal:1440,mobile:false}
  for(let i=-40;i<=298;i++){
    const {page,plane}=layoutAt(i/60)
    for(const v of geometry(view,plane)){
      const y=(v.y+13-page.y)*Math.cos(page.angle)-(v.x-4-page.x)*Math.sin(page.angle)
      assert.ok(y < -201,'Insufficient clearance at frame '+i+' ('+y+')')
    }
  }
})

test('Both sentences about the unit distances and the last line leave time to read',()=>{
  const [first,last]=[may.field+.1,may.pattern].map(at=>news.find(s=>s.at===at))
  assert.ok(last.at-.42-(first.at+.46)>=3.2)
  assert.ok(may.nexus-.42-(last.at+.46)>=5.7)
  assert.ok(may.nexus-.42-(last.at+last.follow[0]+.42)>=2.7)
  assert.equal(may.start+may.nexus,334)
  assert.equal(may.start+may.hall,344)
})

test('385 dots make 1,688 pairs in the square grid and 2,112 in the projected one',()=>{
  // Count from the drawn places alone, without the list the picture uses.
  const pairs=at=>at.reduce((n,[x,y],i)=>n+at.slice(0,i).filter(([u,v])=>Math.abs(Math.hypot(x-u,y-v)-1)<1e-9).length,0)
  const whole=work=>{let step;do step=work.next();while(!step.done);return step.value}
  for(const [pattern,expected] of [[whole(squareGrid()),1688],[whole(projected()),2112]]){
    assert.equal(pattern.at.length,385)
    const places=pattern.at.map(([x,y])=>x.toFixed(6)+' '+y.toFixed(6))
    assert.equal(new Set(places).size,385,'no two dots in one place')
    assert.equal(pairs(pattern.at),expected)
    assert.equal(count(pattern),expected)
    for(const [i,j] of pattern.pairs.flat())near(Math.hypot(pattern.at[i][0]-pattern.at[j][0],pattern.at[i][1]-pattern.at[j][1]),1)
  }
  // One place in the turning pattern for every dot, and the counter ends on the sum.
  assert.equal(new Set(plan().places).size,385)
  assert.equal(tally(beats.release),1688)
  assert.ok(plan().complete[0]<beats.release-.7,'1,688 stands long enough to be read')
  // Nothing of the square grid is left to disappear when the counter starts again.
  assert.equal(released(beats.release),0)
  assert.equal(released(beats.turn-1e-9)>.999,true)
  assert.equal(tally(beats.inward),2112)
  assert.ok(plan().complete[1]<beats.inward-1,'the last number stands for a second')
})

test('Each strike types exactly one letter or space, followed by a separate Enter',()=>{
  assert.equal(command.length,strikes.length)
  for(const [i,t] of strikes.entries()){
    assert.equal(typedAt(t-1/60),i)
    assert.equal(typedAt(t),i+1)
  }
  assert.ok(enter-strikes.at(-1)>.4)
  assert.equal(typedAt(enter),command.length)
})

test('Skunky presses the painted keys as the letters appear, holding Shift only for M',()=>{
  const shift=keysInUse[0]
  assert.deepEqual(keyboard.map(k=>k.at),[...strikes,enter])
  for(const k of keysInUse){
    const tip=position(k.at,k.hand).fingers[k.finger]
    near(tip.x,k.x)
    near(tip.y,k.y+1.65)
    near(tip.press,1)
    near(weight(k.at,k),1)
  }
  near(weight(strikes[0],shift),1)
  near(weight(strikes[1],shift),0)
  assert.deepEqual(keyboard.filter((_,i)=>command[i]===' ').map(k=>[k.hand,k.finger]),
    [['left','thumb'],['right','thumb']])
})

test('The windmill, smile, elbows and working keys all fit in the locked shot',()=>{
  for(const w of [320,390,768,1010,1280,1920]){
    for(const aspect of [.4,.46,.5625,.8,1,1.119,1.12,1.33,1.6,16/9,2.66,3.5]){
      const h=w/aspect
      const {k,left,top,bottom}=framing(w,h)
      near(k*(bottom-top),h)
      assert.ok(top<73 && bottom>550 && bottom<1012)
      assert.ok(left<270 && left+w/k>867)
      if(aspect>=1.12)assert.ok(k*(277-left)>w*.41)
    }
  }
})

test('Skunky reaches the keys from his shoulders with constant arm lengths',()=>{
  const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
  for(let frame=0;frame<=660;frame++){
    const t=frame/60
    const left=position(t,'left'),right=position(t,'right')
    for(const p of [left,right]){
      const {wrist,elbow,shoulder}=p.joints
      near(distance(elbow,shoulder),arms[p.hand].upper)
      near(distance(wrist,elbow),arms[p.hand].lower)
      assert.ok(wrist[0]<elbow[0] && elbow[0]<shoulder[0])
      assert.ok(shoulder[1]<elbow[1])
      const {thumb,index,middle,outside}=p.fingers
      assert.ok(Math.hypot(thumb.x-index.x,thumb.y-index.y)>21)
      for(const tip of [outside,index])assert.ok(Math.hypot(tip.x-middle.x,tip.y-middle.y)>6)
      const prev=position(t-1/60,p.hand)
      assert.ok(Math.hypot(p.x-prev.x,p.y-prev.y)<4)
      assert.ok(distance(elbow,prev.joints.elbow)<5)
    }
    for(const l of Object.values(left.fingers))for(const r of Object.values(right.fingers))
      assert.ok(Math.hypot(r.x-l.x,r.y-l.y)>16)
  }
})

test('The two newswire reports and their perforations travel with the free edge of one sheet',()=>{
  near(paperFeed(1.45).length,14)
  near(paperFeed(2.5).length,256)
  near(paperFeed(6.07).length,256)
  near(paperFeed(6.86).length,376)
  let previous=paperPoint(14)
  for(let i=0;i<1200;i++){
    const {origin,length}=paperFeed(i/120)
    for(const mark of [48,115,129,177,220,334]){
      if(mark+origin>0)near(length-(mark+origin),376-mark)
    }
    const point=paperPoint(length)
    assert.ok(point.y>=previous.y && point.x<=previous.x)
    previous=point
  }
  assert.ok(paperPoint(256).y<550 && previous.y>610)
})

test('The sheet comes up from behind the front bar in one bend, and nothing else is on the rollers',async()=>{
  // From the slot to the front it is one line without a corner or a gap.
  let turn
  for(let s=-slot+1;s<=60;s+=.5){
    const a=paperPoint(s-.5),b=paperPoint(s)
    const dx=b.x-a.x,dy=b.y-a.y,step=Math.hypot(dx,dy),angle=Math.atan2(-dy,-dx)
    assert.ok(step>.3&&step<1.1,`at ${s} a step of ${step.toFixed(2)}`)
    if(turn!==undefined)assert.ok(Math.abs(angle-turn)<.09,`at ${s} a corner of ${(angle-turn).toFixed(2)}`)
    turn=angle
    assert.ok(Math.abs(b.skew-a.skew)<.002)
  }
  // The crest is the highest line across the sheet. It stands clear of the bar,
  // and the other end is hidden below the edge of the enamel.
  for(const u of [0,230]){
    const y=(s,x)=>paperPoint(s).y+paperPoint(s).skew*(u+x-paperPoint(s).x)
    const {x}=paperPoint(-crest)
    for(let s=-slot;s<=40;s++)assert.ok(y(s,x)>=y(-crest,x)-.25,`${s} is above the crest`)
    const top=paperPoint(-crest),end=paperPoint(-slot)
    assert.ok(top.y+top.skew*u<barTop(top.x+u)-12)
    assert.ok(end.y+end.skew*u>lipOfSlot(end.x+u)+3)
  }
  // The painted roller has no paper on it: nothing light between the thin rod
  // and the front bar, nor in the slot under the bar.
  const {data,info}=await sharp('public/may/teleprinter.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const k=info.width/820
  for(let x=275;x<=560;x+=.5)for(const [from,to] of [[268+.05*(x-275),barTop(x)-2],[barFoot(x)+2,lipOfSlot(x)-3]]){
    for(let y=from;y<to;y+=.5){
      const at=4*(Math.round(y*k)*info.width+Math.round(x*k))
      assert.equal(data[at+3],255)
      assert.ok(data[at]<165,`something light on the roller at ${x}, ${y.toFixed(1)}: ${data[at]}`)
    }
  }
})

test('The robot bases, cables and cloth are on the same stationary bench before the first reach',()=>{
  for(const [w,h] of [[390,844],[1322,1125],[1280,720],[1920,720]]){
    const start=workbenchFrame(w,h,may.fold)
    for(let i=-30;i<=574;i++){
      const t=may.fold+i/60
      const set=workbenchFrame(w,h,t)
      if(t<=may.fold+fold.reach)assert.deepEqual(set,start)
      near(set.left,start.left)
      near(set.extent,start.extent)
      assert.ok(set.left<=set.f.left && set.left+set.extent>=set.f.left+set.f.width)
      for(const side of [-1,1]){
        const pose=arm(t-may.fold,side)
        assert.deepEqual(pose.foot,arm(0,side).foot)
        if(t<=may.fold+fold.reach)assert.deepEqual(pose,arm(0,side))
      }
    }
  }
})

test('Both rigid arms keep their corners from the pinch through touchdown',()=>{
  const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
  for(let frame=0;frame<=600;frame++){
    const t=frame/60
    for(const side of [-1,1]){
      const {foot,shoulder,elbow,wrist,contact,open}=arm(t,side)
      near(distance(shoulder,elbow),upper)
      near(distance(elbow,wrist),lower)
      near(distance(wrist,contact),tool)
      assert.ok(elbow[2]>shoulder[2] && contact[2]>foot[2])
      if(t>=fold.pinch&&t<=fold.land){
        near(open,0)
        near(distance(contact,strip(t,side)(span)),0)
      }
      if(t>=fold.rest)near(open,1)
    }
  }
  const high=(fold.lift+fold.land)/2
  assert.ok(strip(high,1)(span)[2]-strip(high,0)(span)[2]>22)
  for(const u of [-1,-.5,0,.5,1]){
    const flat=strip(0,u),done=strip(fold.rest,u)
    assert.deepEqual(flat(0),done(0))
    assert.ok(Math.abs(flat(0)[1]-done(span)[1])<3)
    assert.ok(done(span)[2]>flat(0)[2])
  }
})

test('The desk, monitor and chart keep the score’s counts and accent times',()=>{
  for(const [at,count] of [[trials,trialCount],[jobs.map(j=>j.at),agentCount],
                             [proofs,proofCount],[sequences,sequenceCount]]){
    for(const [i,t] of at.entries()){
      assert.equal(count(t-.0001),i)
      assert.equal(count(t),i+1)
    }
  }
  assert.equal(trialCount(10),3)
  near(may.range+trials[0],44.1);near(may.range+trials[2],45.44)
  assert.deepEqual([0,1,2,3,4].map(row=>jobs.filter(j=>j.row===row).length),[5,10,18,26,34])
  near(may.boot+powerOn,56.4)
  assert.equal(agentCount(powerOn),93)
  assert.equal(stars.length,353)
  assert.equal(new Set(stars.map(s=>s.gx+','+s.gy)).size,353)
  assert.equal(results.length,9)
  assert.deepEqual(results.map(r=>r.label),['12 (i)','12 (ii)','125','138','152','741 (i)','741 (ii)','846','26'])
  assert.equal(proofCount(5.6),9)
  assert.equal(sequences.length,44)
  near(may.nexus+sequences.at(-1),104.49)
  for(const [i,{gx,gy}] of stars.entries()){
    const [x,y]=starPath(i,0,[631,312],33)
    assert.ok(Math.hypot(x-631-33*(gx*Math.cos(.07)-gy*Math.sin(.07)),
      y-312-33*(gx*Math.sin(.07)+gy*Math.cos(.07)))<.001)
  }
})

test('The lamp, printer and power station occupy separate places on the desk',()=>{
  // Profiles in nightdesk, teleprinter and bell, measured in their native
  // drawing coordinates. The shade reaches further right than the foot.
  const {x,y,k}=printer
  assert.ok(x+39*k>341+16)
  assert.ok(x+189*k>413+10)
  assert.ok(x+783*k<658+124*.478-18)
  for(const foot of [609,626,659,739])assert.ok(296<y+foot*k&&y+foot*k<382)
  for(const [w,h] of [[320,568],[390,844],[900,900],[1120,1000],[1280,720],[1600,600]]){
    for(const t of [0,1.7,4.1,7.9,9.3]){
      const f=deskFrame(w,h,t)
      assert.ok(f.left<246 && f.left+f.width>x+783*k+10)
      assert.ok(f.left+f.width<658+124*.478)
    }
  }
})

test('The news desk pans continuously. The windmill shot locks before typing.',()=>{
  for(const [w,h] of [[390,844],[843,846],[990,867],[1280,720],[1600,600]]){
    let last=deskFrame(w,h,9.3).left
    for(let j=1;j<=210;j++){
      const frame=deskFrame(w,h,9.3+j/60)
      const travel=frame.left-last
      assert.ok(travel>=0 && travel<frame.width*.01)
      last=frame.left
    }
    for(const t of [-.16,0,1.5,4.2,again[0]])assert.deepEqual(bootFrame(w,h,t),framing(w,h))
  }
})

test('The lamp stays clear of the words about the 93 agents in every shape',()=>{
  // The brass shade in the room's own units.
  const shade={left:187,right:309,top:-50,bottom:85}
  for(const [w,h] of [[390,844],[720,1280],[768,1024],[900,900],[1200,1000],[1024,768],[1500,1000],[1600,1000],[1280,720],[1408,652]]){
    const {k,left,top}=bootFrame(w,h,-8),a=w/h
    const x=(shade.left-left)*k/w,y=(shade.top-top)*k/h,low=(shade.bottom-top)*k/h
    if(a<1.12){
      // Four lines of headline and three below them.
      const size=Math.min(.0575*w,.033*h),words=.057+8.44*size/h
      assert.ok(y>words,`${w}x${h}: lamp at ${y.toFixed(3)}, words to ${words.toFixed(3)}`)
      assert.ok(x>0&&(shade.right-left)*k<w)
      // It stays there while the camera goes back to Skunky.
      for(let t=-3.06;t<=0;t+=.05){
        const now=bootFrame(w,h,t),at=(shade.top-now.top)*now.k/h
        assert.ok(at>words,`${w}x${h} at ${t.toFixed(2)}: lamp at ${at.toFixed(3)}, words to ${words.toFixed(3)}`)
      }
    }else assert.ok(x>.355||low<.12,`${w}x${h}: lamp at ${x.toFixed(3)}, down to ${low.toFixed(3)}`)
    // The monitor's glass is whole.
    assert.ok((276-left)*k>0&&(537-left)*k<w&&(330-top)*k<h)
  }
})

test('Skunky has left the picture at the monitor before he appears at the drawing board',()=>{
  // His nose is the leftmost part of his head, at 587.
  for(const [w,h] of [[390,844],[720,1280],[768,1024],[1024,768],[1280,720],[1408,652]]){
    const {k,left}=bootFrame(w,h,10.45)
    assert.ok(left+w/k<588,`${w}x${h}: ${(left+w/k).toFixed(1)}`)
    let last=bootFrame(w,h,again[0])
    for(let t=again[0];t<again[1]+.5;t+=1/60){
      const now=bootFrame(w,h,t)
      assert.ok(now.k/last.k<1.03&&now.k>=last.k-1e-9,`${w}x${h} at ${t.toFixed(2)}`)
      last=now
    }
  }
})
