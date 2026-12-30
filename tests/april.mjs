import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
import {sentence} from '../src/february/copy.ts'
import {shots,descriptions} from '../src/april/copy.ts'
import {strokes,factors,point,pencilAt,penAt,shoulderAt,joint,bones,pen,gone,held} from '../src/april/nib.ts'
import {proofView} from '../src/april/proof.ts'
import {april as cut,comparisonOpacity,roomFade} from '../src/april/timing.ts'
import {after,before,frame,speed,turn} from '../src/april/whip.ts'
const fade=roomFade
import {pressPose,pressCamera,contact,compression,release} from '../src/april/pressPose.ts'
import {machineX} from '../src/april/roll.ts'
import {feed,fixCount,roller,wheel,gearAngle,stop} from '../src/april/counter.ts'
import drive from '../src/april/press-drive.json' with {type:'json'}
import {flightAt,returns,playerAt,robotAt,lastDrive,catchTime} from '../src/april/ball.ts'
import {incoming} from '../src/april/catch.ts'
import {catchPose,finger,fingers,thumb,pocket} from '../src/april/grip.ts'
import {aceCalendar} from '../src/april/aceDate.ts'
import {scoreAt} from '../src/april/cards.ts'

const read=path=>readFileSync(path,'utf8')
const near=(x,y,tolerance=1e-6)=>assert.ok(Math.abs(x-y)<tolerance,x+' vs '+y)

test('April preserves all 30 reports and their citations, with five chronological jumps over 69 seconds',()=>{
  const chapter=JSON.parse(read('research/outline/04.json'))
  const stories=[chapter,...chapter.beats].filter(v=>v.film).sort((a,b)=>a.film.order-b.film.order)
  assert.deepEqual(stories.map(s=>s.refs[0]),['w25','primitive','m35','w29','s22'])
  assert.deepEqual(stories.map(s=>s.film.seconds),[28,10,9,11,11])
  let at=169
  for(const [i,s] of stories.entries()){
    const cues=shots.filter(q=>q.at>=at&&q.at<at+s.film.seconds)
    assert.equal(cues[0].at,at+(i===0?4:0))
    if(i===0){
      assert.deepEqual(s.film.cues.map(q=>at+q.at),cues.map(q=>q.at))
      assert.deepEqual(s.film.cues.filter(q=>q.append).map(q=>q.at),[15])
      assert.deepEqual(s.film.line.split('\n'),cues.map(q=>[sentence(q.headline),sentence(q.detail)].filter(Boolean).join(' ')))
    }else assert.equal(cues.map(q=>sentence(q.headline)).join(' '),s.film.line)
    at+=s.film.seconds
  }
  assert.equal(at,238)
  assert.equal(at-169,chapter.seconds)
  const html=read('april.html').split('data-sources="169"')[1].split('</dialog>')[0]
  const jumps=Array.from(html.matchAll(/data-jump="(\d+)"[^>]+>.*?Apr (\d+)<\/button>/g))
  assert.deepEqual(jumps.map(m=>[+m[1],+m[2]]),[[169,7],[197,13],[207,20],[216,21],[227,22]])
  const more=Array.from(html.matchAll(/<details><summary><span>Apr (\d+)/g),m=>+m[1])
  assert.equal(more.length,25)
  assert.match(html,/Each light on the butterfly represents one successful attempt/)
  assert.match(html,/Firefox 148/)
  assert.match(html,/Glasswing.*research\/mythos-preview/)
  assert.deepEqual(more,more.toSorted((a,b)=>a-b))
  const entries=JSON.parse(read('research/2026-catalog.json')).records.filter(r=>r.month===4)
  const notes=Array.from(html.matchAll(/<(section|details)\b[^>]*>(.*?)<\/\1>/g),m=>m[2])
  assert.equal(notes.length,30)
  assert.equal(entries.length,30)
  for(const record of entries){
    const links=[...record.sources.map(s=>s.url),...record.archive]
    assert.ok(notes.some(n=>links.every(url=>n.includes(url.replaceAll('&','&amp;')))),record.id)
  }
  assert.doesNotMatch(html,/atlassian\.net|>Source<|>https?:\/\//)
  assert.match(html,/one pro in December and three more in March/)
})

test('accessible descriptions separate January’s limit, the 2025 matches and the 2026 publication',()=>{
  const cues=new Map(descriptions)
  assert.deepEqual([...cues.keys()],[169,173,179,184,189,197,207,209.4,216,227,232.24])
  for(const s of shots)assert.ok(cues.get(s.at===207?209.4:s.at).includes(sentence(s.headline)))
  assert.match(cues.get(169),/windmill.*butterfly.*key/)
  assert.match(cues.get(173),/April 7.*Mythos Preview.*27-year-old.*OpenBSD/)
  assert.match(cues.get(179),/Firefox.*twice.*successful attempt/)
  assert.match(cues.get(184),/181 times/)
  assert.match(cues.get(189),/restricted access.*Project Glasswing.*patch flaws/)
  assert.match(cues.get(197),/Liam Price.*6, 10 and 15.*2, 3 and 5/)
  assert.match(cues.get(207),/January 27.*Kimi K2\.5.*up to 100/)
  assert.doesNotMatch(cues.get(207),/300/)
  assert.match(cues.get(209.4),/April 20.*Kimi K2\.6.*up to 300/)
  assert.match(cues.get(216),/April 21.*271 security flaws.*Firefox.*Claude Mythos Preview/)
  assert.match(cues.get(227),/April 2025.*lost both matches.*illustrates.*returns two forehands.*second return.*three of five/)
  assert.match(cues.get(232.24),/April 22, 2026.*four pros.*one pro in December 2025 and three more in March 2026/)
})

test('the Ace date rolls forward as the first scorecard turns',()=>{
  assert.match(descriptions.find(([t])=>t===cut.rally)[1],/April 2025. One year earlier/)
  assert.match(descriptions.find(([t])=>t===cut.results)[1],/April 22, 2026. One year later/)
  const old={year:0,when:0,day:0},current={year:1,when:1,day:1}
  assert.deepEqual(aceCalendar(cut.results-.6),old)
  assert.deepEqual(aceCalendar(cut.results+1.69),current)
  assert.deepEqual(aceCalendar(cut.results-.001,true),old)
  assert.deepEqual(aceCalendar(cut.results,true),current)
  assert.deepEqual(aceCalendar(cut.card),old)
  assert.ok(aceCalendar(cut.rally+6.24).year>.8)
  assert.equal(aceCalendar(cut.rally+6.48).year,1)
  let previous=old
  for(let i=-72;i<=210;i++){
    const now=aceCalendar(cut.results+i/120)
    for(const field of Object.keys(now)){
      const step=now[field]-previous[field]
      assert.ok(step>=0&&step<.032)
    }
    previous=now
  }
})

test('the graphite tracks the point of the pencil and the chord follows the three pairwise factors',()=>{
  for(const s of strokes){
    for(let t=s.start;t<=s.end;t+=.002){
      assert.deepEqual(point(s,t),pencilAt(t).tip)
      assert.equal(pencilAt(t).lift,0)
    }
    assert.deepEqual(point(s,s.start),s.points[0])
    assert.deepEqual(point(s,s.end),s.points.at(-1))
  }
  const pairs=[[6,10],[6,15],[10,15]]
  const gcd=(x,y)=>y===0?x:gcd(y,x%y)
  for(const [i,{n,at}] of factors.entries()){
    const [x,y]=pairs[i]
    assert.notEqual(y%x,0)
    assert.equal(n,gcd(x,y))
    near(cut.proof+at,[202.18,203.16,204.14][i])
  }
})

// Where a point of the drawing lies below his elbow, or below his wrist, once the arm is bent (`fold` in proof.ts).
function folded({wrist,bend},x,y,folds=60){
  for(const [j,by] of [[pen.elbow,bend],[pen.wrist,wrist]]){
    if(j===pen.elbow&&y<j.to)continue
    const row=(j.to-j.from)/folds,c=Math.cos(by/folds),s=Math.sin(by/folds)
    for(let i=folds-1;i>=0;i--){
      const u=x-j.x,v=y-j.from-i*row
      x=j.x+c*u-s*v;y=j.from+i*row+s*u+c*v
    }
  }
  return [x,y]
}
// The same on the page.
const laid=(p,x,y)=>[p.x+p.size*(Math.cos(p.turn)*(x-pen.tip[0])-Math.sin(p.turn)*(y-pen.tip[1])),
  p.y+p.size*(Math.sin(p.turn)*(x-pen.tip[0])+Math.cos(p.turn)*(y-pen.tip[1]))]

test('his arm hangs from a shoulder: the elbow opens as he reaches up and folds as he comes down',()=>{
  const writing=s=>Array.from({length:9},(_,i)=>s.start+(s.end-s.start)*i/8)
  const at=(i,k)=>strokes.slice(...i).flatMap(writing).map(t=>penAt(t)[k]*180/Math.PI),mean=v=>v.reduce((a,b)=>a+b)/v.length
  const six=[0,1],ten=[1,3],fifteen=[3,6]
  // Up to the 6 his arm is longer than down at the 10 and the 15, never quite straight.
  assert.ok(mean(at(six,'open'))>mean(at(ten,'open'))+15)
  assert.ok(mean(at(six,'open'))>mean(at(fifteen,'open'))+15)
  for(const o of at([0,6],'open'))assert.ok(o>80&&o<150,'the elbow is at '+o.toFixed())
  // Across the page the forearm swings about the elbow, and the paw takes part of it.
  const swing=i=>mean(at(i,'turn'))+mean(at(i,'wrist'))
  assert.ok(swing(fifteen)-swing(ten)>12,'the forearm only slides along')
  let last=penAt(0),step=0
  for(let t=0;t<gone;t+=1/60){
    const p=penAt(t),lower=p.turn+p.wrist
    // The drawn joints lie where the bones meet, within a finger's breadth of his shoulder.
    const wrist=laid(p,...joint(pen.wrist)),fore=Math.atan2(joint(pen.elbow)[1]-joint(pen.wrist)[1],joint(pen.elbow)[0]-joint(pen.wrist)[0])+lower
    const elbow=[wrist[0]+bones[0]*Math.cos(fore),wrist[1]+bones[0]*Math.sin(fore)]
    const above=Math.atan2(pen.height-joint(pen.elbow)[1],(pen.foot[0]+pen.foot[1])/2-joint(pen.elbow)[0])+lower+p.bend
    const end=[elbow[0]+bones[1]*Math.cos(above),elbow[1]+bones[1]*Math.sin(above)],[X,Y]=shoulderAt(t)
    assert.ok(Math.hypot(end[0]-X,end[1]-Y)<12,`off the shoulder by ${Math.hypot(end[0]-X,end[1]-Y).toFixed()} at ${t.toFixed(2)}`)
    step=Math.max(step,...['turn','wrist','bend'].map(k=>Math.abs(p[k]-last[k])));last=p
  }
  assert.ok(step<.04,'a joint jumps by '+step.toFixed(3))
})
test('while he reaches up, his elbow stays below the picture on every screen',()=>{
  for(const [w,h] of [[1920,1080],[1440,1080],[1376,1032],[1366,960],[1080,1920],[2160,1000],[390,844],[820,1180]])
    for(let t=strokes[0].start;t<strokes[0].end;t+=1/30){
      const p=penAt(t),{paper:f,zoom}=proofView(w,h,t),r=-.096+.039*zoom,[u,v]=laid(p,...folded({...p,bend:0},413,1190))
      const down=(260+Math.sin(r)*(u-235)+Math.cos(r)*(v-224)-f.top)*w/f.width
      assert.ok(down>.97*h,`the crook of his arm is ${(down/h).toFixed(2)} down at ${t.toFixed(2)}, ${w}x${h}`)
    }
})
test('his writing arm is as short as in the closing: a big paw and a short forearm',async()=>{
  const {data,info}=await sharp('public/april/writing.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const ink=y=>{const row=[];for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]>128)row.push(x);return row}
  const middle=y=>{const row=ink(y);return [(row[0]+row.at(-1))/2,y]},wide=y=>{const row=ink(y);return row.at(-1)-row[0]}
  const away=([x,y],[u,v])=>Math.hypot(u-x,v-y)
  const top=[...Array(info.height).keys()].find(y=>ink(y).length),knuckle=[ink(top)[0],top]
  // The wrist is the slimmest place between the pencil and the elbow.
  let slim=450
  for(let y=450;y<800;y++)if(wide(y)<wide(slim))slim=y
  const wrist=middle(slim),elbow=middle((pen.elbow.from+pen.elbow.to)/2)
  const paw=away(knuckle,wrist),forearm=away(wrist,elbow)
  // In his approved drawings a forearm is about one and a half paws long. The arm before
  // this one had 1.8 to a hidden elbow and ran on dead straight, over three in all.
  assert.ok(forearm<1.5*paw,`the forearm is ${(forearm/paw).toFixed(2)} paws long`)
  assert.ok(forearm>.9*paw)
  // In the closing his paw is .36 of the sheet high.
  const sheet=551
  for(const s of strokes)for(let t=s.start;t<=s.end;t+=1/60){
    const p=penAt(t),part=paw*p.size/sheet
    assert.ok(part>.31&&part<.4,`the paw is ${part.toFixed(2)} of the sheet at ${t}`)
  }
  // Wide, no more than one and a half paws of arm ever show below the wrist.
  for(const [w,h] of [[1920,1080],[2160,1000]])for(let t=strokes[0].start;t<gone;t+=1/60){
    const p=penAt(t),{paper:f,zoom}=proofView(w,h,t),r=-.096+.039*zoom,c=Math.cos(p.turn),s=Math.sin(p.turn)
    const X=p.x+p.size*(c*(wrist[0]-pen.tip[0])-s*(wrist[1]-pen.tip[1]))-235,Y=p.y+p.size*(s*(wrist[0]-pen.tip[0])+c*(wrist[1]-pen.tip[1]))-224
    const below=f.top+h*f.width/w-(260+Math.sin(r)*X+Math.cos(r)*Y)
    assert.ok(below<1.5*paw*p.size,`${(below/paw/p.size).toFixed(2)} paws of arm at ${t}, ${w}x${h}`)
  }
})

test('he writes the three numbers with his left paw, like everywhere else, and is off the page before they are joined',async()=>{
  // The tip and the lower end of the arm, as painted. The grip shows the back
  // of a paw with its thumb on the side of the tip, so it is a left one while
  // the arm hangs to the left of the tip.
  const {data,info}=await sharp('public/april/writing.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  assert.deepEqual([info.width,info.height],[pen.width,pen.height])
  const ink=y=>{const row=[];for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]>128)row.push(x);return row}
  let tip=[0,0]
  for(let y=0;y<700;y++){const x=ink(y).at(-1)??0;if(x>tip[0])tip=[x,y]}
  assert.deepEqual(tip,pen.tip)
  const foot=ink(info.height-1);assert.deepEqual([foot[0],foot.at(-1)],pen.foot)
  const top=[...Array(info.height).keys()].find(y=>ink(y).length)
  const on=(p,x,y)=>[p.x+p.size*(Math.cos(p.turn)*(x-pen.tip[0])-Math.sin(p.turn)*(y-pen.tip[1])),
    p.y+p.size*(Math.sin(p.turn)*(x-pen.tip[0])+Math.cos(p.turn)*(y-pen.tip[1]))]
  for(let t=0;t<gone;t+=.02){
    const p=penAt(t)
    assert.ok(p.x>on(p,pen.elbow.x,pen.elbow.from)[0]+75,'the arm comes from the right at '+t)
    // The painting ends in his shoulder. That end never comes into the picture.
    for(const [w,h] of [[1920,1080],[1440,1080],[1080,1920],[2160,1000],[390,844],[360,800],[820,1180]]){
      const {paper:f,zoom}=proofView(w,h,t),r=-.096+.039*zoom
      for(const x of pen.foot){
        const [u,v]=on(p,...folded(p,x,pen.height)),X=u-235,Y=v-224
        const left=(663+Math.cos(r)*X-Math.sin(r)*Y-f.left)*w/f.width,down=(260+Math.sin(r)*X+Math.cos(r)*Y-f.top)*w/f.width
        assert.ok(left<0||down>h,`the arm ends in the picture at ${t}, ${w}x${h}`)
      }
    }
  }
  assert.ok(pencilAt(0).tip[0]<0,'the pencil comes in from the left')
  // Within a number the next digit follows at once: a low hop, or the whole arm would twitch.
  strokes.slice(1).forEach((s,i)=>{
    const from=strokes[i].end,gap=s.start-from,lift=pencilAt((from+s.start)/2).lift
    assert.ok(gap<.1?lift<.15:lift>.9,'lift of '+lift.toFixed(2)+' in '+gap.toFixed(3)+' s')
  })
  // With reduced motion one frame stands: every number is written and in sight.
  assert.ok(held>strokes.at(-1).end&&held<factors[0].at-.608)
  const still=penAt(held),cos=Math.cos(still.turn),sin=Math.sin(still.turn)
  for(const s of strokes)for(const [x,y] of s.points)for(const [i,j] of [[0,0],[-5,0],[5,0],[0,-5],[0,5]]){
    const u=(x+i-still.x)/still.size,v=(y+j-still.y)/still.size
    const X=Math.round(pen.tip[0]+cos*u+sin*v),Y=Math.round(pen.tip[1]-sin*u+cos*v)
    assert.ok(X<0||X>=info.width||Y<0||Y>=info.height||data[(Y*info.width+X)*4+3]<30,'the paw hides a number while it stands')
  }
  // By the time the first line sets out, the paw is below it, and it is gone
  // before the line arrives at the 10.
  const [first]=factors
  assert.ok(gone<first.at-.047)
  let last=pencilAt(strokes.at(-1).end).tip[1]
  for(let t=first.at-.608;t<gone;t+=.02){
    const p=penAt(t),k=(t-first.at+.608)/.561
    assert.ok(p.y>=last,'the paw turns back at '+t);last=p.y
    assert.ok(on(p,pen.tip[0]-300,top)[1]>first.start[1]+(first.end[1]-first.start[1])*k*k*(3-2*k),'the paw covers the first line at '+t)
  }
  for(const [w,h] of [[1920,1080],[1440,1080],[1080,1920],[2160,1000],[390,844]]){
    const {paper:f,zoom}=proofView(w,h,gone),r=-.096+.039*zoom,p=penAt(gone),X=p.x-235,Y=on(p,pen.tip[0]-300,top)[1]-224
    assert.ok((260+Math.sin(r)*X+Math.cos(r)*Y-f.top)*w/f.width>h,`the paw vanishes in the picture, ${w}x${h}`)
  }
})

test('300 holds after the flyby, then the Firefox headline gets a full second before the gears turn',()=>{
  assert.equal(comparisonOpacity(cut.flight+8.4),1)
  assert.equal(comparisonOpacity(cut.press),0)
  assert.equal(roomFade(cut.press),0)
  assert.equal(roomFade(cut.press,true),1)
  const motor=cut.pressAction+drive.motorStart
  near(motor,217.42)
  for(let i=0;i<=60;i++){
    const t=motor-1+i/60
    near(roomFade(t),0)
    near(gearAngle(t-cut.pressAction),0)
    assert.equal(fixCount(t-cut.pressAction),0)
  }
  assert.ok(gearAngle(drive.motorStart+1/60)>0)
  const score=read('tools/april-score.py')
  assert.match(score,/MOTOR = PRESS\+DRIVE\["motorStart"\]/)
  assert.match(score,/place\(MOTOR,/)
})

test('gear speed is continuous at the first sheet, the last imprint and the stop',()=>{
  const dt=1e-6
  for(const t of [drive.motorStart,drive.firstContact,drive.firstContact+drive.feedDuration,stop]){
    near((gearAngle(t)-gearAngle(t-dt))/dt,(gearAngle(t+dt)-gearAngle(t))/dt,1e-4)
  }
  near(gearAngle(stop),gearAngle(contact))
})

test('the camera pans once from the desk to the court and rests before the first forehand',()=>{
  assert.ok(cut.rally-before>cut.pressAction+release+1)
  assert.ok(returns[1].t-after>=.27)
  assert.equal(turn(-before),0)
  near(turn(after),1+frame)
  assert.equal(speed(-before),0);assert.equal(speed(after),0)
  let previous=0
  for(let i=1;i<=84;i++){
    // Always the same way, with no jolt in speed between two frames at 120 Hz.
    const age=-before+(before+after)*i/84
    assert.ok(turn(age)>previous||i===84)
    assert.ok(Math.abs(speed(age)-speed(age-(before+after)/84))<.13)
    near((turn(age)-turn(age-1e-5))/1e-5,speed(age),1e-2)
    previous=turn(age)
  }
  // The picture never goes dark on the way.
  for(let i=0;i<=60;i++)assert.equal(roomFade(cut.rally-.6+i*.02),0)
})

test('with reduced motion the room fades and the court is up ahead of the first forehand',()=>{
  const roomFade=t=>fade(t,true)
  const out=cut.rally-.54,up=cut.rally+.32
  assert.ok(cut.rally+returns[1].t-up>=.29)
  assert.equal(roomFade(out),0)
  assert.equal(roomFade(cut.rally),1)
  assert.equal(roomFade(up),0)
  for(const [start,end,direction] of [[out,cut.rally,1],[cut.rally,up,-1]]){
    let previous=roomFade(start)
    for(let i=1;i<=30;i++){
      const alpha=roomFade(start+(end-start)*i/30)
      const step=direction*(alpha-previous)
      assert.ok(step>0&&step<.051)
      previous=alpha
    }
  }
})

test('all 271 audio contacts agree with the counter, including the tens and hundreds carries',()=>{
  assert.equal(fixCount(.99),0)
  for(let n=1;n<=271;n++){
    const t=1+5.6*(Math.sqrt(.12**2+3.52*(n-1)/270)-.12)/1.76
    assert.equal(fixCount(t-1e-6),n-1)
    assert.equal(fixCount(t),n)
    near(feed(t),n)
    near(roller(t),n)
    near((gearAngle(t)-gearAngle(1))*drive.linesPerTurn/(2*Math.PI),n-1)
    for(const u of [1,10,100])near(wheel(t,u),Math.floor(n/u)%10)
  }
  assert.equal(fixCount(10),271)
})

test('the stamp stays attached to one arm through the reach, contact and release',()=>{
  let prev
  for(let j=0;j<=1000;j++){
    const t=j*.01,b=pressPose(t)
    near(Math.hypot(b.ex-b.sx,b.ey-b.sy),b.upper)
    near(Math.hypot(b.ex-b.wx,b.ey-b.wy),b.lower)
    const bend=Math.atan2(b.ey-b.wy,b.ex-b.wx)-b.angle
    assert.ok(Math.abs(bend)<.5,'wrist folds back at '+t)
    assert.ok(b.ex>b.wx+58,'elbow crosses the wrist at '+t)
    for(const [w,h] of [[390,844],[768,1024],[1120,994],[1440,810],[1600,600]]){
      const f=pressCamera(w,h,t,false)
      assert.ok(f.left+f.width>b.ex+23,'elbow clips at '+t+' on '+w)
      assert.ok(f.top+f.width*h/w>b.y+10,'stamp clips at '+t+' on '+w)
      if(w/h>=1.12)assert.ok((548+machineX-f.left)/f.width>.419,'counter behind text at '+t+' on '+w)
    }
    if(prev)assert.ok(Math.hypot(prev.ex-b.ex,prev.ey-b.ey)<2.5,'elbow snaps at '+t)
    assert.ok(b.lift>=0)
    prev=b
  }
  const down=pressPose(contact)
  near(cut.pressAction+contact,225.10)
  near(down.x,692);near(down.y,436.88)
  near(down.lift,0);near(down.reach,1)
  const score=read('tools/april-score.py')
  const pan=Number(score.match(/^PAN = (\d+)$/m)[1])
  assert.equal(pan,cut.glass-cut.start)
  assert.ok(score.includes('place('+(cut.pressAction+contact-pan).toFixed(2)+',(block'))
  assert.equal(compression(contact-.01),0)
  assert.ok(compression(contact+.04)>1.8)
  assert.equal(compression(release),0)
  for(let t=contact;t<=release;t+=.01){
    const b=pressPose(t)
    near(b.y-compression(t),down.y)
    near(b.x,down.x)
  }
  assert.ok(pressPose(release+.16).lift>15)
  assert.equal(pressPose(9.6).reach,0)
})

test('Skunky leads with his head, carries the stamp through its arc and follows through',()=>{
  const start=pressPose(6.36),brace=pressPose(6.83),apex=pressPose(7.82)
  assert.ok(brace.neckX<start.neckX-22)
  assert.equal(brace.x,start.x)
  assert.ok(apex.neckX<start.neckX-65&&apex.neckY>start.neckY+30)
  assert.ok(apex.sx<start.sx-60&&apex.ey>apex.sy+40)
  assert.ok(apex.angle>.16&&apex.lift>44)
  for(let t=7.08;t<contact-.05;t+=1/60){
    const a=pressPose(t),b=pressPose(t+1/60)
    assert.ok(a.ey>370&&a.ey<400,'elbow leaves the desk at '+t)
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>.6,'stamp stalls at '+t)
  }
  assert.ok(pressPose(contact+.064).neckY>pressPose(contact).neckY+2)
  near(pressPose(9.65).neckX,start.neckX,.02)
})

test('two forehands and two replies from Ace alternate with three bounces and clear the net',()=>{
  assert.deepEqual(returns.slice(1).map(q=>q.t),[.62,1.15,1.57,2.11,2.54,3.03,3.58])
  assert.deepEqual(returns.slice(1).map(q=>q.hit),['player','table','ace','table','player','table','ace'])
  const sounds=read('tools/april-score.py').split('RALLY = (')[1].split(')\n\n')[0]
  for(const q of returns.slice(1)){
    const impact=q.hit==='ace'?'robot':q.hit==='player'?'far':'table'
    assert.ok(sounds.includes('('+(cut.rally+q.t-4).toFixed(2)+',"'+impact+'"'))
  }
  for(const [i,q] of returns.entries()){
    const p=flightAt(q.t)
    near(p.x,q.x);near(p.y+p.z+p.r,q.floor);near(p.z,q.z)
    if(q.hit==='table'){
      near(p.z,0)
      assert.ok(flightAt(q.t-.003).z>0&&flightAt(q.t+.003).z>0)
    }
    if(q.hit==='ace'||q.hit==='player'){
      const blade=q.hit==='ace'?robotAt(q.t):playerAt(q.t)
      assert.ok(Math.hypot(p.x-blade.x,p.y-blade.y)<30)
    }
    if(!i||i===returns.length-1)continue
    for(const dt of [-1e-6,1e-6]){
      const f=flightAt(q.t+dt)
      assert.ok(Math.hypot(f.x-q.x,f.y-p.y)<.002)
    }
  }
  let crossings=0,side
  for(let n=0;n<3581;n++){
    const t=n/1000,r=robotAt(t),p=flightAt(t)
    near(Math.hypot(r.ex-r.sx,r.ey-r.sy),123)
    near(Math.hypot(r.wx-r.ex,r.wy-r.ey),105)
    assert.ok(p.z>=0)
    const left=p.x<(401+(p.floor-361)/.163)
    if(side!==undefined&&left!==side){
      crossings++
      assert.ok(p.z>50)
    }
    side=left
  }
  assert.equal(crossings,3)
  const contact=flightAt(lastDrive),r=robotAt(lastDrive)
  assert.ok(contact.z>90&&Math.hypot((r.x-contact.x)/r.narrow,r.y-contact.y)+contact.r<35)
  assert.ok(robotAt(lastDrive-.05).x>r.x&&robotAt(lastDrive+.05).x<r.x)
  for(const [w,h] of [[390,844],[720,720],[1280,720],[1280,520]]){
    const pt=catchPose(w,h,catchTime)
    const p=incoming(w,h,catchTime,[.82*w,.66*h],.01*w)
    near(p.x,pt.x);near(p.y,pt.y);near(p.r,pt.r)
  }
})

test('the forearm, fist and hitting face turn clockwise as one rigid grip on both drives',()=>{
  const wrist=[-250,91,39],index=[-1,108,22],butt=[-229,199,0],edge=[137,-6,8.2]
  const length=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]))
  for(const at of [.62,2.54]){
    let last=0
    for(let i=-27;i<=0;i++){
      const {project}=playerAt(at+i/120)
      const right=project(0,0,-1)[0]
      assert.ok(right>=last)
      last=right
      for(const end of [index,butt,edge]){
        near(length(project(...wrist),project(...end)),length(wrist,end))
      }
    }
    const ready=playerAt(at-.23),hit=playerAt(at)
    assert.ok(hit.project(0,0,-1)[0]>.84)
    // The cuff turns toward us as the blade face narrows. A rotation
    // in screen space alone would leave the two spans unchanged.
    const cuff=p=>p.project(-250,91,-5)[0]-p.project(-250,91,83)[0]
    const face=p=>p.project(137,-6,8.2)[0]-p.project(-134,-2,8.2)[0]
    assert.ok(cuff(hit)>1.36*cuff(ready))
    assert.ok(face(hit)<.69*face(ready))
    assert.ok(playerAt(at+.25).project(0,0,-1)[0]<last)
  }
})

test('December flips once and March counts one, two, three on the four recorded clicks',()=>{
  const score=read('tools/april-score.py').split('def scorecard():')[1].split('def journal():')[0]
  for(const [row,n,at] of [[0,1,7.13],[1,1,7.55],[1,2,7.87],[1,3,8.19]]){
    assert.ok(score.includes('('+(cut.rally+at-4).toFixed(2)+','))
    const moving=scoreAt(row,at-.092)
    near(moving.turn,.5)
    assert.equal(moving.previous,n-1)
    assert.equal(moving.next,n)
    for(const dt of [.116,0,.067]){
      assert.deepEqual(scoreAt(row,at+dt),{previous:n,next:n,turn:0})
    }
  }
})

test('one pencil stroke follows the date underline with no extra tap after the last flip',()=>{
  const score=read('tools/april-score.py').split('def scorecard():')[1].split('def journal():')[0]
  const [,start,end]=read('src/april/journal.ts').match(/const appear=ease\(([\d.]+),([\d.]+),t\)/)
  const strokes=[...score.matchAll(/o\.pencil_stroke\(([\d.]+),([\d.]+),/g)]
  assert.equal(strokes.length,1)
  const [,at,length]=strokes[0]
  near(Number(at)+4,cut.rally+Number(start))
  near(Number(at)+Number(length)+4,cut.rally+Number(end))
  for(const [,tap] of score.matchAll(/o\.tap\(([\d.]+),/g)){
    assert.ok(Number(tap)+4<cut.rally+7.13,'only the card landing should tap')
  }
})

test('Skunky catches the return palm out, then turns the same grip toward the camera',()=>{
  const sounds=read('tools/april-score.py')
  assert.ok(sounds.includes('place('+(cut.rally+catchTime-4).toFixed(2)+',glove'))
  const distance=([x,y,z,r])=>Math.hypot(x-pocket[0],y-pocket[1],z-pocket[2])-r
  assert.equal(fingers.length,3,'his paw has three fingers and a thumb')
  const digits=t=>fingers.map((_,i)=>finger(i,t)).concat([thumb(t)])
  for(const section of digits(catchTime))assert.ok(distance(section.at(-1))>1.4)
  for(let i=0;i<=75;i++){
    const t=4.24+i/60
    for(const section of digits(t)){
      assert.ok(distance(section.at(-1))<1.05,'loose grip at '+t)
      assert.ok(Math.min(...section.map(distance))>.95,'finger inside the ball at '+t)
    }
  }
  for(const [w,h] of [[390,844],[720,720],[1280,720],[1600,600]]){
    const hit=catchPose(w,h,catchTime),show=catchPose(w,h,4.97)
    assert.ok(hit.rotate(0,0,1)[2]<-.78&&show.rotate(0,0,1)[2]>.98)
    assert.ok(hit.rotate(1,0,0)[0]<0&&show.rotate(1,0,0)[0]>0)
    const from=[.79*w,.41*h]
    let radius=.009*w
    const start=incoming(w,h,lastDrive,from,radius)
    near(start.x,from[0]);near(start.y,from[1])
    for(let j=1;j<=46;j++){
      const q=incoming(w,h,lastDrive+j*.01,from,.009*w)
      assert.ok(q.r>radius)
      radius=q.r
    }
    let previous=-1
    for(let i=0;i<=120;i++){
      const t=4.156+i/120
      const p=catchPose(w,h,t),q=incoming(w,h,t,from,.009*w)
      const facing=p.rotate(0,0,1)[2]
      assert.ok(facing>previous-.001,'reversed wrist at '+t)
      previous=facing
      near(q.x,p.x);near(q.y,p.y);near(q.r,p.r)
      near(Math.hypot((p.x-p.cx)/p.r,(p.y-p.cy)/p.r,p.bz),Math.hypot(...pocket))
      assert.ok(q.x>q.r&&q.x+q.r<w&&q.y>q.r&&q.y+q.r<h)
    }
  }
})
