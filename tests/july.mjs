import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {length as previous} from '../src/june/timing.ts'
import {length,july,beat,leave,signalAt,results,kicks,travel,marks,exposure,leaving} from '../src/july/timing.ts'
import {bridgeScale,deskPost,riverPost,scale,stopX,stopY,trackY} from '../src/june/framing.ts'
import {departure,trainPose} from '../src/july/express.ts'
import {news,narration,parameters} from '../src/july/copy.ts'
import {sentence} from '../src/february/copy.ts'
import {game,pass,field,runner,XI} from '../src/july/pitch.ts'
import {breachTip,strike,trail,archiveView,glowAt,vaultView,pan} from '../src/july/archive.ts'
import {doorPose,wheel,hinge,locks,middle,thick,on} from '../src/july/vault.ts'
import {project,upright,mirrored,floor,scaleAt} from '../src/july/strongwall.ts'
import {question,findings,responseAt,monitor} from '../src/july/investigation.ts'
import {impact,debris} from '../src/july/fracture.ts'
import {centre,facet,radial,rim,routes,sealed,entry,terminal,traceNotes,parameterLights} from '../src/july/signals.ts'
import {hallView} from '../src/july/armillary.ts'
import {at} from '../src/july/frame.ts'
import {position,contact,bellAt} from '../src/windmill/film.ts'
import {sequence} from '../src/windmill/replay.ts'
import {legal,play} from '../src/windmill/puzzle.ts'
import {marbleLens} from '../src/windmill/geometry.ts'
import wheelCues from '../art/windmill/cues.json' with {type:'json'}

const close=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)
const same=(a,b)=>{assert.equal(a.length,b.length);a.forEach((v,i)=>close(v,b[i]))}
const text=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')

test('July runs 44 bars after June and uses the written tempo for its train, scoreboard and kicks',()=>{
  assert.equal(previous,498)
  assert.equal(july.start,previous)
  assert.equal(length,580)
  assert.match(text('art/july/July.abc'),/^Q:1\/4=132$/m)
  assert.match(text('art/july/July.abc'),/^M:4\/4$/m)
  close(44*4*beat+2,july.end)
  same([signalAt,leave,...results,...kicks].map(t=>t/beat),[3,4,18,22,26,33,35,37,39,41])
  assert.equal(travel(signalAt),0)
  assert.equal(travel(leave),0)
  let speed=0
  for(let i=0;i<14*60;i++){
    const v=60*(travel((i+1)/60)-travel(i/60))
    assert.ok(v>=speed-1e-7&&v<=541.200001)
    speed=v
  }
  close(speed,541.2)
})

test('The signal stands beyond the sleepers and stays on the same spot on the bridge as June',()=>{
  function checkFoot(post,railY,k){
    close(post.y+204*post.scale,post.foot)
    close((post.foot-railY)/k,-43)
  }
  checkFoot(deskPost,trackY(deskPost.x),scale)
  checkFoot(riverPost,stopY,bridgeScale)
  for(const [w,h] of [[390,844],[768,1024],[1280,720],[844,390]]){
    for(let i=0;i<=6*60;i++){
      const {post,d,line,scale:k}=trainPose(w,h,i/60)
      checkFoot(post,0,1)
      close((post.x+d)*bridgeScale+stopX,riverPost.x)
      assert.ok(line+(post.y-64*post.scale)*k>.10*h)
    }
  }
})

test('The monitor reveal follows the signal lens until the bridge camera takes over',()=>{
  for(const [w,h] of [[390,844],[1280,720],[844,390]]){
    const from=[w*.35,h*.48]
    const lens=({nose,line,post,scale})=>[nose+post.x*scale,line+post.y*scale]
    same(lens(trainPose(w,h,0,from)),from)
    for(let i=0;i<=70;i++){
      const t=i/60,base=trainPose(w,h,t),pan=trainPose(w,h,t,from)
      const [x,y]=lens(base)
      same(lens(pan),[x+pan.dx,y+pan.dy])
      close(pan.nose-base.nose,pan.dx)
      close(pan.line-base.line,pan.dy)
    }
    same(lens(trainPose(w,h,1.11,from)),lens(trainPose(w,h,1.11)))
  }
})

test('The engine and coaches pass in front of the green signal, including the reduced-motion pose',t=>{
  const art={engine:{},coach:{},waterfront:{}},order=[]
  const prior=globalThis.Path2D
  t.after(()=>{if(prior)globalThis.Path2D=prior;else delete globalThis.Path2D})
  globalThis.Path2D=class{
    ellipse(x,y,rx,ry){this.lens=x===0&&y===0&&rx===34&&ry===34}
  }
  const gradient=()=>({addColorStop(){}})
  const c=new Proxy({
    globalAlpha:1,createLinearGradient:gradient,createRadialGradient:gradient,
    fill(p){if(p?.lens)order.push('signal')},
    drawImage(image){if(image===art.engine||image===art.coach)order.push('train')}
  },{get:(obj,key)=>obj[key]??(()=>{})})
  for(const [w,h] of [[390,844],[1280,720]]){
    for(const [time,low] of [[3.48,false],[3.96,false],[4.61,false],[4,true]]){
      order.length=0
      departure(c,w,h,time,low,art)
      assert.equal(order[0],'signal')
      assert.ok(order.includes('train'))
    }
  }
})

test('The five notes from the opening return as the investigators switch models and the lead sheet fits July',()=>{
  const score=text('art/july/July.abc')
  assert.match(score,/^L:1\/8$/m)
  assert.match(score,/^K:D$/m)
  const bars=score.split('\n').filter(l=>l.startsWith('"'))
    .flatMap(line=>line.split('|').filter(Boolean)).map(bar=>bar.replace(/^"[^"]+"/,''))
  assert.equal(bars.length,44)
  for(const [i,bar] of bars.entries()){
    const notes=bar.match(/[a-gA-Gz][,']?\d*-?/g)
    assert.equal(notes?.join(''),bar)
    assert.equal(notes.reduce((n,k)=>n+Number(k.match(/\d+/)?.[0]??1),0),8,'Bar '+(i+1))
    if(bar.endsWith('-')){
      const held=bar.match(/([a-gA-G][,']?)\d*-$/)[1]
      assert.ok(bars[i+1]?.startsWith(held),'Tie from bar '+(i+1))
    }
  }
  const theme=i=>(bars[i]+bars[i+1]).replace(/-[a-gA-G][,']?\d*/g,'').replace(/[\d-]/g,'')
  assert.equal(theme(0),'DEFAd')
  assert.equal(theme(24),"defad'")
  assert.ok(Math.abs(24*4*beat-july.local)<1)
})

test('All eleven captions match the outline, their timestamps and accessible descriptions',()=>{
  const m=JSON.parse(text('research/outline/07.json'))
  const sections=[m,...m.beats].filter(s=>s.film).sort((a,b)=>a.film.order-b.film.order)
  const captions=sections.flatMap(s=>s.film.line.split('\n'))
  assert.deepEqual([...marks],[...news.map(s=>s.at),july.end])
  assert.equal(captions.length,11)
  assert.deepEqual(news.map(s=>sentence(s.lines)),captions)
  const html=text('july.html')
  let t=0
  for(const {film,refs} of sections){
    assert.ok(html.includes('id="story-'+refs[0]+'"><button data-jump="'+(previous+t)+'"'),refs)
    t+=film.seconds
  }
  assert.equal(t,july.end)
  assert.deepEqual(news.filter(s=>s.quiet).map(s=>s.at),[july.breach,july.trace,july.letter])
  assert.deepEqual(narration.map(n=>n[0]),news.map(n=>previous+n.at))
  for(const [i,s] of news.entries()){
    const next=marks[i+1]
    const {from,full,until,hidden}=exposure(s.at,next)
    assert.ok(s.at<=from&&from<full&&full<until&&until<hidden)
    if(i+1<news.length)assert.ok(hidden<=next)
    assert.ok(narration[i][1].includes(captions[i]))
    // Leave at least 1.5 seconds out of each window for the date and
    // transitions. Count only time with fully opaque headline lettering.
    const budget=Math.min(next-s.at-1.5,until-full)
    assert.ok(captions[i].split(/\s+/).length*60<=150*budget,captions[i])
  }
})

test('Twenty-two players share one pitch. The ball meets each runner, crosses the line and casts a grounded shadow',()=>{
  assert.equal(XI.length,22)
  for(const [i,k] of kicks.entries()){
    const p=game(k)
    assert.equal(p.i,i)
    same([p.x,p.y],runner(i,k))
    close(p.z,.107)
    if(i) same(p.spot,pass(i-1,1).spot)
    for(let j=0;j<=80;j++){
      const s=pass(i,j/80)
      same(s.grass,field(s.x,s.y))
      close(s.grass[0],s.spot[0])
      assert.ok(s.spot[1]<s.grass[1])
    }
  }
  const goal=pass(4,1)
  assert.ok(goal.y>1&&Math.abs(goal.x-.5)<.05)
  assert.equal(game(july.math).fade,1)
  assert.equal(game(22.1).fade,0)
})

test('The spark breaks the front glass. Shards fall, rebound and rest on the archive floor even after a seek',()=>{
  close(impact,entry.impact)
  assert.ok(breachTip(impact)>0&&breachTip(impact)<.222)
  const start=debris(strike,0)
  for(const {vertices} of start){
    for(const [x,y] of vertices)assert.ok(x>343&&x<431&&y>190&&y<322)
  }
  const falling=debris(strike,.32)
  const end=debris(strike,1.5)
  assert.ok(falling.some(p=>p.cy<p.floor-10))
  assert.ok(falling.some(p=>p.cy>330))
  assert.ok(falling.some(p=>p.w<0))
  for(const p of end){
    close(p.floor,p.cy)
    assert.ok(p.floor>=348&&p.floor<=385)
  }
  assert.deepEqual(debris(strike,6),end)
  assert.deepEqual(debris(strike,.32),falling)
  assert.deepEqual(debris(strike,0),start)
})

test('The spark opens the safe before the camera reaches the incident response desk',()=>{
  same(trail(breachTip(entry.contact)),wheel)
  const {contact,unbolt,swing,open,desk}=entry
  assert.ok(impact<contact&&contact<unbolt&&unbolt<swing&&swing<open&&open<entry.pan)
  assert.equal(doorPose(contact).turn,0)
  assert.equal(doorPose(unbolt).turn,1)
  assert.equal(doorPose(swing).released,1)
  assert.equal(doorPose(swing).opening,0)
  assert.equal(doorPose(open).opening,1)
  // First the front is seen, then only the edge, then the back.
  assert.ok(doorPose(swing).ahead>0&&doorPose(open).ahead< -thick)
  let last=doorPose(swing).ahead,edgeOn=0
  for(let i=1;i<=120;i++){
    const o=doorPose(swing+(open-swing)*i/120)
    assert.ok(o.ahead<last+.01)
    assert.ok(o.end<locks.edge)
    if(o.ahead<0&&o.ahead> -thick)edgeOn++
    last=o.ahead
  }
  assert.ok(edgeOn>0&&edgeOn<20)
  assert.equal(pan(open),0)
  assert.equal(pan(desk),1)
  assert.ok(entry.pan<terminal.alert&&terminal.alert<desk&&desk<terminal.keys[0])
  for(const [w,h] of [[320,568],[390,844],[768,1024],[960,540],[1200,900],[1600,600],[1024,990]]){
    const view=vaultView(w,h,open)
    for(const t of [contact,(contact+unbolt)/2,unbolt,swing]){
      const moving=vaultView(w,h,t)
      assert.ok(at(moving,...project(upright,locks.locked/locks.edge,0,hinge.out))[0]<.98*w)
    }
    assert.ok(at(view,...on(upright,doorPose(open),middle+1,0,thick))[0]>.02*w&&at(view,900,230)[0]<.98*w)
    assert.ok(at(archiveView(w,h,open),516,230)[0]>w)
    for(let i=0;i<128;i++){
      const t=impact+(contact-impact)*i/127
      const [x,y]=at(vaultView(w,h,t),...trail(breachTip(t)))
      assert.ok(x>.1*w&&x<.95*w&&y>.24*h&&y<.88*h)
    }
  }
})

test('Flat bars travel under six wall loops before the July door leaves its jamb',()=>{
  assert.equal(locks.count,6)
  assert.ok(locks.locked>locks.keeper+locks.half)
  assert.ok(locks.edge<locks.keeper-locks.half)
  assert.ok(locks.free<locks.edge&&locks.free>locks.guide+locks.half)
  assert.ok(entry.swing-entry.unbolt>=.12)
  let radius=locks.locked,clear=0
  for(let j=0;j<=240;j++){
    const t=entry.contact+(entry.swing-entry.contact)*j/240
    const pose=doorPose(t)
    assert.equal(pose.angle,0)
    same(on(upright,pose,middle,0),project(upright,0,0,hinge.out))
    assert.ok(pose.end<=radius)
    radius=pose.end
    if(pose.end<locks.keeper-locks.half)clear++
  }
  assert.ok(clear>50&&clear<195)
  close(radius,locks.free)
  // Seek back through the contact frame from the open shelf.
  assert.ok(doorPose(entry.open).ahead<0)
  assert.equal(doorPose(entry.contact).end,locks.locked)
})

test('The July vault lies in the wall of the painting and turns around one upright pin',()=>{
  // Points on the inner edge of the painted ring, in units of the painting.
  const painted=[[773,126.5],[801.5,127.8],[846,149],[871.5,187.8],[879,225],[873.5,260.5],[857.8,293.3],
    [832.8,319],[800.3,336],[765,341],[701.8,318.3],[681.8,297.5],[667.8,271.8]]
  const {contact,swing,open}=entry
  for(const [x,y] of painted){
    let best=Infinity
    for(let i=0;i<720;i++){
      const [u,v]=project(upright,Math.cos(Math.PI*i/360),Math.sin(Math.PI*i/360),0)
      best=Math.min(best,Math.hypot(u-x,v-y))
    }
    assert.ok(best<2.6,'the ring misses '+[x,y]+' by '+best.toFixed(2))
  }
  // Lines along the wall meet at one level, uprights stay upright.
  for(const up of [-.9,.3,.9]){
    const [[x,y],[u,v]]=[project(upright,-1,up,0),project(upright,1,up,0)]
    close(y+(325-x)*(v-y)/(u-x),261.374)
    close(x,project(upright,-1,0,0)[0])
  }
  // The pin holds still. The far edge comes towards us before it goes back.
  const pin=project(upright,hinge.along,0,hinge.out)
  let nearest=0
  for(let i=0;i<=120;i++){
    const o=doorPose(swing+(open-swing)*i/120),[x,top]=on(upright,o,middle,1),[u,foot]=on(upright,o,middle,-1)
    same(on(upright,o,0,0),pin);close(x,u);assert.ok(foot-top>90)
    nearest=Math.max(nearest,scaleAt(hinge.along+2*middle*o.cs,hinge.out+2*middle*o.sn))
  }
  assert.ok(nearest>1.08*scaleAt(1,0))
  assert.ok(scaleAt(hinge.along+2*middle*doorPose(open).cs,hinge.out+2*middle*doorPose(open).sn)<scaleAt(hinge.along,0))
  // What stands on the floor touches its own reflection there.
  const [x,y]=project(upright,.2,floor,.1),[u,v]=project(mirrored,.2,floor,.1)
  close(x,u);close(y,-v)
  assert.equal(doorPose(contact).angle,0)
})

test('One incident log connects both refusals and the local investigation',()=>{
  const {keys,refusals}=terminal
  assert.equal(keys.length,question.length)
  for(const [i,t] of keys.entries()){
    assert.equal(responseAt(t-.001).prompt,question.slice(0,i))
    assert.equal(responseAt(t).prompt,question.slice(0,i+1))
  }
  assert.ok(keys.at(-1)<refusals[0]&&refusals[1]<terminal.switch)
  assert.equal(refusals.length,2)
  for(const [i,t] of refusals.entries()){
    assert.equal(responseAt(t-.001).declined,i)
    const s=responseAt(t)
    assert.equal(s.declined,i+1)
    assert.equal(s.prompt,question)
    assert.equal(s.local,0)
  }
  const all=responseAt(terminal.switch+.5)
  assert.deepEqual(all,{prompt:question,declined:2,local:1,lift:0,steps:0})
  assert.equal(traceNotes.length,8)
  for(const [i,t] of traceNotes.entries()){
    if(i)close(t-traceNotes[i-1],beat)
    assert.equal(responseAt(t-.001).steps,i)
    const s=responseAt(t)
    assert.equal(s.steps,i+1)
    assert.equal(s.lift,1)
    assert.equal(s.prompt,question)
  }
  assert.ok(traceNotes.at(-1)+2<july.weights)
  assert.deepEqual(responseAt(terminal.switch+.5),all)
  const earlier=news.find(item=>item.at===july.trace)
  assert.match(sentence(earlier.lines),/Hugging Face asked Claude Opus and Fable to analyze its logs/)
  assert.doesNotMatch(sentence(earlier.lines),/GPT/)
  const stat=news.filter(item=>sentence(item.lines).includes('17,000'))
  assert.deepEqual(stat.map(item=>item.at),[july.local])
  // With the heading hidden, we still need to know which model did
  // the work Claude declined, whose logs it read and how long it took.
  assert.match(sentence(stat[0].lines),/Open-weight GLM-5\.2 analyzed Hugging Face’s 17,000\+ log entries in hours instead of days/)
  // The screen lists what GLM-5.2 got done, in the order it finishes.
  // Naming the attacker's steps here reads as three new problems.
  assert.deepEqual([...findings],['Payloads decoded','Credentials mapped','Timeline rebuilt'])
  assert.match(stat[0].description,/decodes the attacker’s payloads, maps the credentials involved and rebuilds the timeline/)
})

test('All four corners of the question, replies and findings clear the headline and player controls',()=>{
  for(const [w,h] of [[320,568],[390,844],[768,1024],[960,540],[1200,900],[1600,600],[1024,990]]){
    for(const t of [37,...terminal.refusals,43.36,...traceNotes,48.4,49.46]){
      const view=archiveView(w,h,t),small=w/h<1.12
      const [x0,y0]=at(view,monitor[0]-137,monitor[1]-101)
      const [x1,y1]=at(view,monitor[0]+137,monitor[1]+103)
      assert.ok(x0>(small?.04:.40)*w&&x1<w&&y0>(small?.37:.08)*h&&y1<.9*h,
        `${w}×${h} crops the incident log at ${t}`)
    }
  }
})

test('The July 27 comparison counts total parameters in units of one GPT-3',()=>{
  const {k3Trillions,gpt3Billions,ratio}=parameters
  assert.equal(k3Trillions,2.8)
  assert.equal(gpt3Billions,175)
  assert.equal(ratio,16)
  assert.equal(ratio,1+parameterLights.length)
  const story=news.find(s=>s.at===july.weights)
  assert.equal(sentence(story.lines),'Moonshot released Kimi K3’s weights. The model has 2.8 trillion parameters.')
  assert.match(story.description,/GPT-3 had 175 billion parameters\. Kimi K3 has 16 times as many\./)
  const {until}=exposure(july.weights,july.letter)
  // The finished grid can be read in peace before the camera leaves.
  assert.ok(until-(routes.at(-1).hit+.2)>3.5)
  assert.ok(leaving[0]-routes.at(-1).hit>2.4&&leaving[0]<until&&leaving[1]<july.letter+1)
})

test('Kimi grows from one fixed top-left square to a symmetric four-by-four grid on the glass notes',()=>{
  const lit=new Set(['0,0'])
  const counts=[3,4,6,9,11,13,15,16]
  assert.deepEqual([...new Set(parameterLights.map(cell=>cell.hit))],routes.map(r=>r.hit))
  for(const [i,r] of routes.entries()){
    for(const {col,row,hit} of parameterLights){
      if(hit!==r.hit)continue
      assert.ok([col,row].every(x=>Number.isInteger(x)&&x>=0&&x<4))
      assert.ok(!lit.has([col,row].join()))
      lit.add([col,row].join())
    }
    assert.equal(lit.size,counts[i])
    for(const cell of lit){
      const [col,row]=cell.split(',').map(Number)
      assert.ok(lit.has([row,col].join()))
      if(col)assert.ok(lit.has([col-1,row].join()))
      if(row)assert.ok(lit.has([col,row-1].join()))
    }
  }
})

test('Each light enters the hoop, follows the brass to one shield and leaves only after Kimi appears',()=>{
  assert.equal(routes.length,8)
  assert.equal(new Set(routes.map(r=>r.angle)).size,8)
  assert.equal(new Set(routes.map(r=>r.input(0).join(','))).size,8)
  for(const [i,r] of routes.entries()){
    assert.ok(july.weights+.38<r.launch&&r.launch<r.join&&r.join<r.hinge&&r.hinge<r.hit)
    assert.ok(r.hit<sealed&&sealed<r.send&&r.send+1.04<july.letter)
    if(i){
      close(r.hit-routes[i-1].hit,beat*.5)
      close(r.send-routes[i-1].send,beat*.25)
    }
    same(r.input(1),[-rim,0])
    same(r.track(0),r.input(1))
    same(r.position(r.join),r.track(0))
    same(r.track(1),r.lift(0))
    same(r.position(r.hinge),r.track(1))
    same(r.position(r.hit),radial(r.angle,facet))
    same(r.position(r.hit),r.output(0))
    for(let k=0;k<=30;k++)close(Math.hypot(...r.track(k/30)),rim)
    for(const [w,h] of [[390,844],[768,1024],[960,540],[1200,900],[1600,600]]){
      const view=hallView(w,h,r.hit)
      const [x,y]=at(view,...r.position(r.hit).map((v,k)=>centre[k]+v))
      const margin=21*w/view.width
      assert.ok(x>margin&&x<w-margin&&y>margin&&y<h-margin,`${w}×${h} shield ${i} out of frame`)
    }
  }
})

test('The same legal route survives chapter jumps, scrubbing and reduced motion',()=>{
  let next=1
  for(const [chapter,events] of Object.entries(wheelCues)){
    let cursor=0
    for(const e of events){
      const step=sequence[e.move-1]
      assert.equal(e.move,next++)
      assert.ok(e.at-e.lead>=cursor-1e-9)
      cursor=e.at+e.duration
      assert.deepEqual(position(chapter,e.at-e.lead).state,step.before)
      assert.ok(legal(step.before).includes(step.move))
      assert.equal(e.action,step.move==='turn'?'turn':step.before.bells!==step.after.bells?'bell':'roll')
      const tap=contact(chapter,e.at)
      close(tap.phase,.8)
      assert.deepEqual(tap.step,step)
      assert.equal(position(chapter,e.at).move,step.move)
      close(position(chapter,e.at+e.duration*.5).progress,.5)
      const result=position(chapter,cursor)
      assert.deepEqual(result.state,play(step.before,step.move))
      assert.equal(result.finish,0)
      assert.equal(result.move,undefined)
      if(e.action==='bell')assert.equal(result.arrival,0)
      assert.deepEqual(position(chapter,0,true),position(chapter,100,true))
      assert.equal(position(chapter,e.at,true).move,undefined)
    }
  }
  assert.equal(next,sequence.length+1)
  const j=position('july',78.56)
  assert.deepEqual(position('july',69.8).state,position('march',15).state)
  assert.equal(j.state.at,1)
  assert.equal(j.state.bells,0)
  assert.deepEqual(j.state,position('august',60.2).state)
  assert.deepEqual(marbleLens(j),marbleLens(position('august',61)))
  assert.deepEqual(position('august',bellAt-.001).state.bells,0)
  assert.deepEqual(position('august',bellAt).state.bells,1)
  assert.deepEqual(position('september',20).state,position('august',66).state)
  for(const cue of wheelCues.september){
    const eighths=(cue.at-20)*144/30
    assert.ok(Math.abs(eighths-Math.round(eighths))<.00001)
  }
  assert.equal(position('september',24.999).state.bells,1)
  assert.equal(position('september',25).arrival,0)
  assert.equal(position('september',25.61).state.bells,3)
  close(position('september',25.61).arrival,.61)
  assert.deepEqual(position('september',29.6).state,sequence[23].before)
  for(const chapter of Object.keys(wheelCues)){
    const end=position(chapter,100)
    assert.deepEqual(position(chapter,1,true).state,end.state)
    assert.equal(end.finish,chapter==='november'?100-85.25:0)
  }
})

test('The light in the glass box cools without a jump, and the alarm is one',()=>{
  const parts=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
  const jumps=[]
  let last=glowAt(27.2)
  assert.equal(last,'#ffcf79')
  for(let i=1;i<=180;i++){
    const t=27.2+i/60,now=glowAt(t)
    assert.match(now,/^#[0-9a-f]{6}$/)
    if(Math.max(...parts(now).map((v,j)=>Math.abs(v-parts(last)[j])))>24)jumps.push([last,now])
    last=now
  }
  assert.deepEqual(jumps,[['#85f5e8','#ff5942']])
})
