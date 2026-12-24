import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
import {banks,onPanel,toggle} from '../src/june/relay.ts'
import {bench,stations,joint,rigAt,dieHeight,pinLength,insert,sharedCode,socket} from '../src/june/pins.ts'
import {capitals,spin,project,radius,earth} from '../src/june/earth.ts'
import {patches,tileAt} from '../src/june/shell.ts'
import {recording,decoded,sentenceLayout,windmillTime} from '../src/june/recording.ts'
import {june,length,starts,cues,stationDistance,departDistance,railCuts,railAt,onFilm,deskAt,onDesk,yardCues,driver,
        events,windowOffset} from '../src/june/timing.ts'
import {news,narration,exposure,trainingTimes} from '../src/june/copy.ts'
import {sentence} from '../src/february/copy.ts'
import {length as mayLength} from '../src/may/timing.ts'
import {at,bottom} from '../src/june/camera.ts'
import {deskCamera,nose,trackY,engineView,platformCamera,platformY,platformScale,
        horizon,stopY,stopNose,lantern,postX,postY,postScale,bezel} from '../src/june/framing.ts'
import {rallyAt} from '../src/june/board.ts'
import {reading} from '../src/june/clock.ts'
import {yields,drops,liquid} from '../src/june/lab.ts'
import {sewingAt} from '../src/june/seam.ts'
import {windowAt} from '../src/june/window.ts'
import {pins} from '../src/june/package.ts'
import {cels} from '../src/june/art.ts'
import {carry,coaches,depth,frontAt,lamps,noseAt,own,pitch,project as onGround,steam,sunAt,trackAt,turnAt,yard,yardCamera} from '../src/june/yard.ts'

const read=p=>readFileSync(p,'utf8')
const close=(a,b,margin=1e-7)=>assert.ok(Math.abs(a-b)<=margin,a+' vs '+b)
const views=[[320,568],[390,844],[768,1024],[571,571],[1120,1000],[1366,768],[1440,900],[1600,600],[1920,525]]

test('June starts at 6:14 and its twelve scenes match the timed script and source jumps',()=>{
  const m=JSON.parse(read('research/outline/06.json'))
  const film=[m,...m.beats].filter(b=>b.film).sort((a,b)=>a.film.order-b.film.order)
  const ids=['training-jobs','m49','stripe-ruby','ace','m50','s29','s30','enpire','w42','b7','w43','brain2qwerty']
  assert.equal(mayLength,june.start)
  assert.equal(length,498)
  assert.deepEqual(film.map(s=>s.refs[0]),ids)
  assert.equal(m.seconds,124)
  let seconds=0
  for(const [i,s] of film.entries()){
    assert.equal(starts[i],seconds)
    seconds+=s.film.seconds
    const text=news.filter(n=>n.at>=starts[i]&&n.at<seconds)
      .map(n=>[sentence(n.lines),n.follow?.slice(1).join(' ')].filter(Boolean).join(' ')).join(' ')
    assert.equal(text,s.film.line)
  }
  assert.equal(seconds,june.end)
  const notes=read('june.html').split('data-sources="374"')[1].split('</dialog>')[0]
  assert.deepEqual(Array.from(notes.matchAll(/<section id="story-([^"]+)"/g),m=>m[1]),ids)
  const jumps=Array.from(notes.matchAll(/data-jump="(\d+)"[^>]+>.*?Jun (\d+)<\/button>/g))
  assert.deepEqual(jumps.map(j=>Number(j[1])),starts.map(at=>june.start+at))
  assert.deepEqual(jumps.map(j=>Number(j[2])),[4,9,9,10,12,16,17,18,22,24,24,29])
  assert.equal((notes.match(/<details>/g)||[]).length,28)
  assert.ok(!notes.includes('undefined'))
  for(const link of ['claude-fable-5-mythos-5','ai.sony/archive/','redeploying-fable-5','1stproof.org',
     'ai-chemist-improves-reaction','42529462','theguardian.com/global-development','newsroom.ibm.com',
     'recursive-self-improvement','2606.19980','patch-the-planet','Five-Eyes-cyber','jalapeno-inference-chip','brain2qwerty-brain-ai'])assert.ok(notes.includes(link),link)
})

test('Every June caption has a date, a matching description and time to read',()=>{
  assert.deepEqual(narration.map(c=>c[0]),news.map(n=>june.start+n.at))
  for(const [i,n] of news.entries()){
    const end=news[i+1]?.at??june.end
    assert.match(n.day,/June \d+, 2026/)
    assert.ok(narration[i][1].includes(sentence(n.lines)))
    const count=x=>x.trim().split(/\s+/).length
    const more=n.follow?.slice(1).join(' ')||''
    if(n.follow){
      assert.ok(narration[i][1].includes(more))
      assert.ok(60*count(more)<=150*(end-n.at-n.follow[0]-.69),more)
    }
    const words=count(sentence(n.lines)+' '+more)
    // Budget the actual time at full opacity, even for the two
    // intertitles sharing the same globe. The outline separately
    // reserves at least 1.5 s of orientation time in every scene.
    const {visible,until}=exposure(n.at,end)
    assert.ok(60*words<=150*(until-visible),n.day)
  }
  const sony=news.filter(n=>n.at>=june.ace&&n.at<june.stop)
  assert.deepEqual(sony.map(n=>n.day),['June 10, 2026','June 10, 2026'])
  assert.match(sentence(sony[0].lines),/Sony reported/)
  assert.ok(sony.every(n=>!sentence(n.lines).includes('April')))
  assert.match(read('june.html'),/On April 21, it won both matches against Miu Hirano/)
  assert.deepEqual(news.filter(n=>n.quiet).map(n=>n.at),[june.stop,june.security,june.seam])
  assert.match(narration.at(-3)[1],/robot training.*no extra pay/)
  assert.match(narration[0][1],/Claude.*debug flag.*2–3 days.*2 hours/)
  assert.match(narration.at(2)[1],/Stripe’s 50-million-line Ruby codebase in a day.*over two months.*red to green/)
  assert.match(narration.at(-7)[1],/10,080 reactions.*16\.6% to 25\.2%/)
  assert.match(narration.at(-5)[1],/US, UK, Canada, Australia and NZ.*accelerates cyberattacks/)
  assert.match(narration.at(-4)[1],/Codex.*fuzzing lab in hours instead of weeks/)
  assert.match(narration.at(-2)[1],/AI.*circuits.*chip.*9 months.*18–24/)
  assert.match(narration.at(-1)[1],/used only brain signals to decode what people typed.*61%.*recording play back/)
})

test('The engine starts at rest and brakes after the signal, stopping short of the post',()=>{
  close(departDistance(cues.leave),0)
  close(departDistance(cues.leave+.0001),0)
  close(lnSpeed(9),494,1e-6)
  function lnSpeed(t){return (departDistance(t+.001)-departDistance(t))/.001}
  close(lantern(cues.red-.1),0)
  close(lantern(cues.red+.1),1)
  assert.ok(cues.brake>cues.red+.1)
  close(stationDistance(cues.halt),0)
  close(stopNose(cues.halt),stopNose(railAt(june.proof)))
  assert.ok(stopNose(cues.halt)<postX-31*postScale)
  let prev=Infinity
  for(let j=0;j<350;j++){
    const t=cues.brake+j/100
    const forward=stationDistance(t)-stationDistance(t+.01)
    assert.ok(forward>=-1e-8&&forward<=prev+1e-8)
    prev=forward
  }
})

test('The desk engine stays in the picture until the pillar has crossed it',()=>{
  for(const [w,h] of views)for(let t=yardCues.from;t<=onDesk(8.37);t+=1/60){
    const action=deskAt(t),front=nose(action)
    const [x,y]=at(deskCamera(w,h,action),front,trackY(front))
    assert.ok(x>w/2&&x<w&&y>0&&y<h,w+'x'+h+' at '+t)
    assert.ok(nose(deskAt(t+1/60))>front)
  }
})

test('The steam clears on the same engine, both rails line up, and the signal becomes the watch',()=>{
  for(const [w,h] of views){
    let last=-Infinity
    for(let t=yardCues.steam+.48*(yardCues.to-yardCues.steam);t<=yardCues.to;t+=1/60){
      const action=railAt(t),f=platformCamera(w,h,action),e=engineView(f,action)
      close(e.y,at(f,0,platformY)[1]);close(e.mag,platformScale*w/f.width)
      assert.ok(e.x>last&&e.x>w/2,w+'x'+h+' at '+t)
      if(last===-Infinity)assert.ok(e.x<w,w+'x'+h)
      last=e.x
    }
    for(let t=22.42;t<=24.24;t+=.02){
      close(at(platformCamera(w,h,t),0,platformY)[1],at(horizon(w,h,t),0,stopY)[1])
    }
    const t=35.1,f=horizon(w,h,t),q=bezel(w,h,t)
    const lens=at(f,postX,postY)
    close(lens[0],q.x);close(lens[1],q.y);close(postScale*34*w/f.width,q.main)
  }
})

// The part of a lamp that can show in the picture, from its foot to its cap.
const inView=(l,f)=>{
  const [x,y]=onGround(l.x,0,l.z),[,top]=onGround(l.x,1.95,l.z),r=.18*(y-top)
  return x>f.left-r&&x<f.left+f.width+r&&y>f.top&&top<bottom(f)
}
test('Every lamp in the yard turns green as the new gauge reaches it',()=>{
  for(const l of lamps){
    close(l.d,depth(l.x,l.z));close(l.turn,turnAt(l.x,l.z))
    close(frontAt(l.x,l.turn),l.z)
    assert.ok(frontAt(l.x,l.turn-.01)>l.z&&frontAt(l.x,l.turn+.01)<l.z)
  }
  // The yard opens with red lamps in front of the train and none behind the steam.
  const near=lamps.filter(l=>l.d<60)
  assert.ok(near.length>60&&near.every(l=>l.turn>yardCues.from))
  for(const [w,h] of [...views,[1920,1080],[1080,1920]]){
    const first=lamps.filter(l=>inView(l,yardCamera(w,h,yardCues.from)))
    const last=lamps.filter(l=>inView(l,yardCamera(w,h,yardCues.steam)))
    assert.ok(first.some(l=>l.turn>yardCues.from)&&last.length>100)
    assert.ok(last.every(l=>l.turn<yardCues.steam),w+'x'+h)
  }
})

test('The lantern on the footbridge follows the lamps beside the train and clears before the steam',()=>{
  close(yardCues.lamp,yardCues.bar+4*1.8)
  const beside=lamps.filter(l=>Math.abs(l.x-own)<pitch)
  assert.ok(beside.length>40)
  assert.ok(yardCues.lamp>Math.max(...beside.map(l=>l.turn)))
  assert.ok(noseAt(yardCues.lamp)>11&&yardCues.lamp<yardCues.last&&yardCues.last<yardCues.steam)
})

// Safari draws a sheared strip twenty times slower when it starts or ends inside a pixel.
test('The train is cut from its paintings on whole pixels, without a gap',()=>{
  const strips=[],before=[globalThis.document,globalThis.Path2D]
  const context=canvas=>new Proxy({canvas,globalAlpha:1,drawImage(...a){if(a.length===9&&/engine|coach/.test(a[0].name))strips.push(a)}},
    {get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}})})
  globalThis.document={createElement(){const el={};const c=context(el);el.getContext=()=>c;return el}}
  globalThis.Path2D=class{constructor(){return new Proxy(this,{get:()=>()=>{}})}}
  try{
    const art=Object.fromEntries(cels.map(name=>[name,{name,width:1062,height:887}]))
    for(const [w,h] of [[390,844],[1920,1080]])for(let t=yardCues.from;t<yardCues.steam;t+=.31){
      strips.length=0
      yard(context({width:w,height:h}),w,h,t,false,art)
      let last
      for(const [im,x,,width,,to,,shown] of strips){
        assert.ok(Number.isInteger(x)&&Number.isInteger(width)&&width>0&&x+width<=im.width,t+': '+x+' '+width)
        assert.equal(shown,width)
        if(last?.im===im&&x>last.x)assert.ok(x<last.x+last.width&&to-last.to===x-last.x,t+': gap before '+x)
        last={im,x,width,to}
      }
      if(t>yardCues.bar&&t<yardCues.last)assert.ok(strips.length>9,w+' '+t)
    }
  }finally{[globalThis.document,globalThis.Path2D]=before}
})

test('The train crosses the yard at one speed with the new gauge laid ahead of it',()=>{
  close(noseAt(yardCues.last),11)
  close(yardCues.speed*.9,2*Math.PI*driver)
  close(yardCues.stroke*4,.9)
  for(let t=yardCues.from;t<yardCues.steam;t+=1/60){
    close(noseAt(t)-noseAt(t+1/60),yardCues.speed/60)
    // Its own track and the two on either side are ready before it arrives.
    for(let i=-2;i<=2;i++)assert.ok(frontAt(trackAt(i),t)<noseAt(t),i+' at '+t)
    for(let i=0;i<8;i++)assert.ok(frontAt(own+(i+1)*pitch,t)>frontAt(own+i*pitch,t))
  }
  for(let i=1;i<coaches.length;i++)close(coaches[i]-coaches[i-1],coaches[1]-coaches[0])
})

test('The painted train keeps its own perspective as it moves along the track',()=>{
  // The camera that painted the plates puts the near end of each car 12.6 m away.
  const front=12.6
  for(const car of [{art:'yard-engine',left:1277,top:505,side:8.75,length:18},{art:'yard-coach',left:1247,top:508,side:8.75,length:20}]){
    for(let u=car.left;u<car.left+1080;u+=27)for(const v of [car.top,760,1180]){
      const [x,y]=carry(car,u,v,0)
      close(x,u,1e-6);close(y,v,1e-6)
    }
    for(const shift of [-9,-3,0,8,40,110])for(const height of [.2,2.4,4]){
      for(let back=0;back<=car.length;back+=1.5){
        const point=carry(car,...onGround(car.side,height,front+back),shift)
        const [x,y]=onGround(car.side,height,front+back+shift)
        close(point[0],x,1e-6);close(point[1],y,1e-6)
      }
      for(let across=0;across<=2.9;across+=.29){
        const point=carry(car,...onGround(car.side+across,height,front),shift)
        const [x,y]=onGround(car.side+across,height,front+shift)
        close(point[0],x,1e-6);close(point[1],y,1e-6)
      }
    }
  }
})

test('One day passes over the yard between its opening and the steam',()=>{
  assert.ok(sunAt(yardCues.from).height<0&&sunAt(yardCues.steam).height<0)
  const day=Array.from({length:651},(_,i)=>yardCues.from+i*(yardCues.steam-yardCues.from)/650).map(t=>({t,...sunAt(t)}))
  const up=day.filter(s=>s.height>0),noon=day.reduce((a,b)=>a.height>b.height?a:b)
  const rise=up[0].t,set=up.at(-1).t
  assert.ok(rise>yardCues.from&&set<yardCues.steam&&set-rise>9)
  assert.equal(up.length,day.filter(s=>s.t>=rise&&s.t<=set).length)
  assert.ok(Math.abs(noon.t-(rise+set)/2)<.05)
  // It rises on the left and sets on the right without turning back.
  for(let i=1;i<day.length;i++){
    assert.ok(day[i].x>day[i-1].x)
    if(day[i-1].t>=rise&&day[i].t<=set)assert.ok((day[i].height-day[i-1].height)*(noon.t-day[i].t)>=-1e-9)
  }
})

test('The yard gives way to the station behind solid steam',()=>{
  let shown='yard',cuts=0
  for(let i=0;i<=600;i++){
    const covers=[],c={globalAlpha:1,save(){},restore(){},translate(){},rotate(){},drawImage(){},
      createLinearGradient:()=>({addColorStop(){}}),fillRect(){covers.push(c.globalAlpha)}}
    let set
    steam(c,1440,900,i/600,{'yard-steam':{width:960,height:640}},()=>{set='yard'},()=>{set='station'})
    if(set!==shown){close(covers[0],1);shown=set;cuts++}
  }
  assert.equal(shown,'station');assert.equal(cuts,1)
})

test('The miniature paddles meet the ball before the two rail rebounds',()=>{
  for(let i=0;i<2;i++){
    const time=cues.hits[i],bounce=cues.returns[i],sign=i?1:-1
    const contact=rallyAt(time)
    close(contact.x*sign,83.1);close(contact.y,-25)
    assert.ok(sign*rallyAt(time-.01).x<83.1&&sign*rallyAt(time+.01).x<83.1)
    close(rallyAt(bounce).x,0);close(rallyAt(bounce).y,3)
    assert.ok(rallyAt(bounce-.01).y<3&&rallyAt(bounce+.01).y<3)
  }
})

test('One dial rewinds to twelve before the logged 7 hours 32 minutes and 41 seconds',()=>{
  assert.equal(reading(39.12).text,'4–5 weeks')
  const reset=reading(cues.calendar)
  close(reset.m,0);close(reset.h,0);assert.equal(reset.elapsed,0)
  let last=0
  for(let t=39.8;t<47;t+=1/60){
    const {elapsed,m,h}=reading(t)
    assert.ok(elapsed>=last)
    close(h*43200,elapsed);close(m*3600,elapsed)
    last=elapsed
  }
  assert.equal(reading(cues.hands).text,'7h 32m 41s')
  assert.equal(last,27161)
})

test('The two cylinders share one zero, one scale and a distinct impact for each drop',()=>{
  assert.deepEqual(yields,[16.6,25.2])
  const bottom=liquid(0,railAt(june.lab)).level
  close(bottom,liquid(1,railAt(june.lab)).level)
  const heights=[]
  for(const i of [0,1]){
    const points=drops[i]
    close(points[0],cues.liquid[i][0]);close(points.at(-1),cues.liquid[i][1])
    points.forEach((t,k)=>{
      close(liquid(i,t).percentage,yields[i]*k/points.length)
      close(liquid(i,t+.22).percentage,yields[i]*(k+1)/points.length)
    })
    heights.push(bottom-liquid(i,57).level)
  }
  close(heights[0]/heights[1],16.6/25.2)
})

test('All 24 stitches advance the fabric with the needle clear of the cloth',()=>{
  const {pedal,period,release}=cues
  close(sewingAt(pedal).foot,0)
  for(let i=0;i<24;i++){
    const t=pedal+period*i,s=sewingAt(t+.125)
    assert.ok(s.tip>603)
    close(s.run,i);close(s.turn,i+.5)
    for(const dt of [.01,.055,.089,.106,.154,.178])close(sewingAt(t+dt).run,i)
    assert.ok(sewingAt(t+.19).tip<603)
    close(sewingAt(t+period).run,i+1)
  }
  close(sewingAt(release).run,24);close(sewingAt(release).turn,24)
  close(sewingAt(release+.43).foot,1)
  assert.ok(sewingAt(79).x<sewingAt(76.25).x)
})

test('Both sides of the window pass in one direction and the lamp comes on after the factory exits',()=>{
  let previous=windowAt(78).left
  for(let i=0;i<=300;i++){
    const {left,right,light}=windowAt(78+i/60)
    assert.ok(left<=previous)
    assert.ok(right-left>1.5)
    if(light>0)assert.ok(left<0&&right<.5)
    previous=left
  }
  const centre=windowAt(80.38)
  assert.ok(centre.left<0&&centre.right>1)
  close(centre.light,0)
  close(windowAt(june.silicon-windowOffset+.56).light,1)
})

test('Each of the 98 traveling lights starts on a physical terminal of the chip',async()=>{
  const data=await sharp('public/june/chip.webp').resize(1000).ensureAlpha().raw().toBuffer()
  assert.deepEqual(pins.map(side=>side.length),[24,24,26,24])
  for(let k=0;k<4;k++){
    const lit=i=>{
      const [x,y]=[[i,69],[930,i],[999-i,930],[69,999-i]][k]
      return data[4*(x+y*1000)+3]>160
    }
    let count=0
    for(let i=1;i<1000;i++)if(lit(i)&&!lit(i-1))count++
    assert.equal(count,pins[k].length)
    for(const p of pins[k]){
      const i=Math.round(500+p)
      assert.ok(lit(i)&&lit(i-1)&&lit(i+1),k+' '+i)
    }
  }
})

test('The desk and the station share the railway clock on either side of the yard',()=>{
  const cuts=[june.ace,june.stop,june.proof,june.lab,june.fleet]
  assert.equal(cuts.length+1,railCuts.length)
  close(deskAt(june.launch),railCuts[0])
  cuts.forEach((cut,i)=>{
    close(railAt(cut),railCuts[i+1])
    close(onFilm(railCuts[i+1]),cut)
  })
  for(let frame=0;frame<58*60;frame++){
    const t=frame/60
    close(railAt(onFilm(t)),t)
    assert.ok(onFilm(t+1/60)>onFilm(t))
    // The yard adds five bars of 1.8 s between the two.
    close(deskAt(onDesk(t)),t)
    close(onFilm(t)-onDesk(t),5*1.8)
  }
  close(deskAt(yardCues.bar),railAt(yardCues.bar+5*1.8))
  // The station takes over after the last action seen on the desk.
  assert.ok(railAt(yardCues.steam)>8.37)
  assert.ok(onFilm(cues.halt)<june.proof)
  assert.ok(onFilm(cues.liquid[1][1])<june.fleet)
  close(june.seam-windowOffset,68)
  close(events.ready,june.launch-1.45)
})

test('The switch sends light from contact to socket, outwards along every row',()=>{
  assert.deepEqual(onPanel(-260,-200),[228,151])
  assert.deepEqual(onPanel(260,200),[877,447])
  const before=toggle(events.toggle-.15),after=toggle(events.toggle+.15)
  assert.equal(before.active,0)
  assert.equal(after.active,1)
  assert.ok(before.y>0&&after.y<0)
  const lamps=banks.flatMap(b=>b.lamps)
  assert.equal(new Set(lamps.map(({a,b})=>[a,b].join())).size,112)
  for(const {end,lamps,side} of banks){
    assert.ok(end>events.toggle)
    for(const [i,lamp] of lamps.entries()){
      assert.ok(lamp.fail<events.toggle)
      close(lamp.restore,end+i*.125)
      if(i)assert.ok(side*(lamp.a-lamps[i-1].a)>0)
    }
  }
  close(Math.min(...lamps.map(l=>l.restore)),events.flow)
  close(Math.max(...lamps.map(l=>l.restore)),events.ready)
})

const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
test('ENPIRE times one agent per robot, then shows eight pairs exchanging code',()=>{
  const story=news.find(n=>n.at===june.fleet)
  assert.match(sentence(story.lines),/Each AI agent trained one robot to insert pins/)
  assert.match(story.scene,/same time.*shared code.*near-perfect accuracy/)
  const [first,group]=trainingTimes
  assert.deepEqual(first.slice(1),['1 pair training alone','90+ min'])
  assert.deepEqual(group.slice(1),[stations.length+' pairs sharing code','~40 min'])
  close(june.fleet+group[0]+.44,events.reveal)
  assert.ok(june.fleet+first[0]+.44<=events.miss)
  const {visible,until}=exposure(june.fleet,june.security)
  const text=[sentence(story.lines),...trainingTimes.flatMap(([,key,value])=>[key,value])]
  assert.ok(text.join(' ').split(/\s+/).length*60<=150*(until-visible))
  for(const s of stations){
    const next=stations[s.i+2]
    assert.equal(sharedCode(s.seat-.001,s),undefined)
    if(!next){assert.equal(sharedCode(s.seat,s),undefined);continue}
    close(distance(sharedCode(s.seat,s),[s.side*socket,s.at,2]),0)
    close(distance(sharedCode(next.seat,s),[next.side*socket,next.at,2]),0)
    assert.equal(sharedCode(next.seat+.001,s),undefined)
    for(let i=1;i<60;i++){
      const [x,y,z]=sharedCode(s.seat+(next.seat-s.seat)*i/60,s)
      assert.ok(x===0||y===s.at||y===next.at)
      assert.ok(Math.abs(x)<=socket&&y<=s.at&&y>=next.at&&z===2)
    }
  }
})

test('One pin catches the rim, then all eight fit without stretching a link or moving a base',()=>{
  const solo=stations[7],miss=rigAt(events.miss,solo)
  close(miss.tip[0]-solo.hole[0],28)
  close(miss.tip[2],dieHeight)
  assert.equal(stations.length,8)
  const feet=new Set()
  for(const s of stations){
    const {x,y}=bench(s.foot)
    feet.add([x,y].join())
    const at=events.seat(s.i),contact=rigAt(at,s)
    close(contact.tip[0],s.hole[0])
    close(contact.tip[1],s.hole[1])
    close(contact.tip[2],dieHeight-insert)
    close(contact.jaw,0)
    close(rigAt(at+.24,s).jaw,1)
    for(let frame=0;frame<=600;frame++){
      const t=june.fleet+frame/60
      const {shoulder,foot,elbow,wrist,tip,contact,jaw,inserted}=rigAt(t,s)
      assert.equal(foot,s.foot)
      close(distance(shoulder,elbow),joint[0])
      close(distance(elbow,wrist),joint[1])
      close(wrist[0],tip[0]);close(wrist[1],tip[1])
      if(tip[2]<dieHeight)close(tip[0],s.hole[0])
      if(jaw>0)close(inserted,insert)
      if(t<=at)close(contact[2]-tip[2],pinLength-12)
      else close(tip[2],dieHeight-insert)
    }
  }
  assert.equal(feet.size,8)
})

test('Five visible signals precede 37 distinct glass patches, with the last tile in the centre',()=>{
  assert.equal(capitals.length,5)
  for(const [lon,lat,at] of capitals){
    const {x,y,z}=project(lon,lat,spin(at))
    assert.ok(z>0&&at>=june.security&&at<events.patch)
    close(Math.hypot(x,y,radius*z),radius)
  }
  assert.equal(patches.length,37)
  assert.equal(new Set(patches.map(p=>[p.cx,p.cy].join())).size,37)
  for(const [i,p] of patches.entries()){
    close(p.at,events.latch(i))
    const {center:{x,y,z},r,u}=tileAt(p,p.at)
    assert.equal(u,1)
    assert.ok(tileAt(p,p.at-1/60).u<1)
    assert.equal(tileAt(p,p.at-.58).u,0)
    close(r,195);close(Math.hypot(x,y,z),r)
    if(i)assert.ok(p.at>patches[i-1].at)
  }
  const last=patches.at(-1)
  close(last.cx,0);close(last.cy,0)
  assert.ok(last.at<june.seam)
})

test('Each pulse arrives with its word, then the windmill changes on the complete sentence',()=>{
  let previous=''
  const expected=['Make','Make it','Make it snow','Make it snow again.']
  assert.equal(recording.length,expected.length)
  const audio=read('tools/june-score.py')
  const beats=audio.match(/DECODED = \((.+)\)/)[1].split(',').map(Number)
  assert.deepEqual(beats,[...events.decoded])
  for(const [i,{start,at}] of recording.entries()){
    close(at-start,events.travel)
    assert.ok(start>(recording[i-1]?.at??june.signals))
    assert.equal(decoded(start),previous)
    assert.equal(decoded(at-.001),previous)
    assert.equal(decoded(at),expected[i])
    previous=expected[i]
  }
  assert.ok(events.snow-recording.at(-1).at>.85)
  close(windmillTime(events.snow),4.5)
  assert.ok(windmillTime(june.end-1)>7.99)
  assert.equal(decoded(june.end),previous)
  assert.equal(decoded(june.signals),'')
})

test('Both lines on the monitor stay separate as the example moves under the windmill',()=>{
  for(let i=0;i<241;i++){
    const t=119+i/120,{x,y,x2,y2,em}=sentenceLayout(t)
    assert.ok(y2-y>=em || x2-x>=7*.6*em,'overlap at '+t)
    assert.ok(x>=12&&x2+11*.6*em<233&&y2<=186)
  }
})

test('The yard’s paintings keep their briefs, and its layers fit the camera that draws them',async()=>{
  const {masters,totalUSD}=JSON.parse(read('art/june/yard-usage.json'))
  close(totalUSD,masters.reduce((sum,m)=>sum+m.costUSD,0))
  assert.equal(new Set(masters.map(m=>m.name)).size,masters.length)
  for(const m of masters){
    const brief=JSON.parse(read('art/briefs/'+m.name+'.json'))
    assert.equal(brief.model,m.model);assert.equal(brief.size,m.width+'x'+m.height)
    assert.match(m.sha256,/^[0-9a-f]{64}$/)
  }
  // Both plates run down to the bottom of the painted frame, at 1440 pixels.
  const plates={yard:1440-150,'yard-iron':1440-250}
  for(const name of cels.filter(name=>name.startsWith('yard'))){
    const {width,height,hasAlpha}=await sharp('public/june/'+name+'.webp').metadata()
    if(plates[name])assert.deepEqual([width,height],[2560,plates[name]])
    // Only the three skies fill their frame. The rest are cut out.
    assert.equal(hasAlpha,!/dawn|noon|dusk/.test(name),name)
  }
})

// Nine hundred dots, one by one under the outline of the land, cost Safari
// more than the rest of the scene together.
test('The dots on the globe are laid down in one go for each colour',t=>{
  const previous={document:globalThis.document,Path2D:globalThis.Path2D}
  t.after(()=>{for(const [k,v] of Object.entries(previous))if(v===undefined)delete globalThis[k];else globalThis[k]=v})
  globalThis.Path2D=class{dots=0;rect(){this.dots++}moveTo(){}lineTo(){}closePath(){}ellipse(){}bezierCurveTo(){}}
  const pen=seen=>new Proxy({globalAlpha:1,canvas:{}},{get:(o,k)=>k in o?o[k]:(...a)=>{seen?.(k,a);return k.startsWith('create')?{addColorStop(){}}:undefined}})
  globalThis.document={createElement:()=>({getContext:()=>pen()})}
  for(const time of [80,82,90]){
    let single=0;const together=[]
    earth(pen((k,[path])=>{if(k==='fillRect')single++;if(k==='fill'&&path?.dots)together.push(path.dots)}),time)
    assert.ok(single<60,single+' rectangles')
    assert.equal(together.length,2)
    assert.ok(together[0]+together[1]>800)
  }
})
