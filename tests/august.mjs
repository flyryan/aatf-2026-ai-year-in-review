import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync,statSync} from 'node:fs'
import sharp from 'sharp'
import {sentence} from '../src/february/copy.ts'
import {length as previous} from '../src/july/timing.ts'
import {news,narration} from '../src/august/copy.ts'
import {august,beat,clockText,cues,display,gameCount,leaves,length,marks,raceTimes,spokenBound,watch} from '../src/august/timing.ts'
import {lengths,stepLength,stride} from '../src/august/stride.ts'
import {agents,joined} from '../src/august/inquiry.ts'
import {names} from '../src/august/art.ts'
import {hand,response} from '../src/august/gesture.ts'
import {watchFlight} from '../src/august/traveller.ts'
import {sketch,stars} from '../src/august/triangles.ts'
import {signs,signTime,words} from '../src/august/timing.ts'
import {rail,sails} from '../src/august/causeway.ts'
import {calendarCam,leafAt} from '../src/august/almanac.ts'
import {shot} from '../src/march/camera.ts'
import {at,bottom} from '../src/june/camera.ts'
import {cabinCamera,interior,intoCabin,projection,screenCamera,skyline,through} from '../src/august/passage.ts'

const text=path=>readFileSync(path,'utf8')
const json=path=>JSON.parse(text(path))
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b)

test('August keeps fourteen timed stories in order, with the patient speaking last',()=>{
  const outline=json('research/outline/08.json')
  const sections=[outline,...outline.beats].filter(s=>s.film).sort((a,b)=>a.film.order-b.film.order)
  assert.equal(sections.length,14)
  const lines=sections.flatMap(s=>s.film.line.split('\n'))
  assert.equal(august.start,previous)
  assert.equal(length,673)
  // A supporting line counts toward the reading time of its headline.
  const script=s=>[sentence(s.lines),...s.follow?.slice(1)??[]].join(' ')
  assert.deepEqual(news.map(script),lines)
  assert.deepEqual([...news.map(s=>s.at),august.end],marks)
  assert.deepEqual(narration.map(n=>n[0]),news.map(n=>previous+n.at))
  const html=text('august.html')
  let offset=0
  for(const {film,refs} of sections){
    assert.ok(html.includes('id="story-'+refs[0]+'"><button data-jump="'+(previous+offset)+'"'),refs[0])
    offset+=film.seconds
  }
  assert.equal(offset,august.end)
  assert.deepEqual(news.filter(s=>s.quiet).map(s=>s.at),[august.work,august.hold,august.network])
  for(const [i,{at}] of news.entries()){
    const next=marks[i+1]
    const {from,full,until,hidden}=display(at,next)
    assert.ok(at<=from&&from<full&&full<until&&until<hidden)
    assert.ok(narration[i][1].includes(lines[i]))
    if(next!==august.end){
      assert.ok(hidden<=next)
      assert.ok(lines[i].split(/\s+/).length*60<=150*(until-full),lines[i])
    }else{
      assert.ok(hidden>august.end&&until===august.end)
      assert.match(lines[i],/^“I could see everything in the room clearly\.”$/)
    }
  }
  const codex=marks.indexOf(august.codex)
  assert.match(narration[codex][1],/Asana’s project management app/)
  assert.match(lines[codex],/Four years into rewriting tests.*expected five more.*Codex.*two weeks/)
  assert.match(lines[marks.indexOf(august.arc)],/183 public ARC-AGI-3 levels/)
  assert.match(narration[marks.indexOf(august.network)][1],/METR report.*August 26.*Investigators.*July’s.*Hugging Face/)
  for(const [at,phrase] of [[0,/Astra.*triangle puzzle.*Paul Erdős/],[26,/LTX-2\.5/],[46,/watermark/]]){
    assert.match(lines[marks.indexOf(at)],phrase)
  }
})

test('The five-star example works, then the last two notes light only the two single-color triangles',()=>{
  const {results}=cues
  const five=sketch(results[4]),six=sketch(5)
  assert.equal(five.enter,0)
  assert.equal(five.spark,1)
  assert.equal(six.enter,1)
  assert.equal(stars.length,6)
  const id=(a,b)=>Math.min(a,b)*6+Math.max(a,b)
  const completed=({strokes})=>new Map(strokes.filter(s=>s.length===1).map(s=>[id(s.from,s.to),s]))
  const first=completed(five),last=completed(six)
  assert.equal(first.size,10)
  assert.equal(last.size,15)
  for(const [k,line] of first)assert.deepEqual(last.get(k),line)
  const triangles=[]
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)for(let k=j+1;k<6;k++){
    const edges=[id(i,j),id(j,k),id(k,i)].map(e=>last.get(e))
    if(edges.every(e=>e.gold===edges[0].gold)){
      assert.equal(k,5)
      triangles.push({corners:[i,j,k],gold:edges[0].gold,at:Math.max(...edges.map(e=>e.at))})
    }
  }
  assert.deepEqual(triangles.map(t=>t.at),results.slice(-2))
  assert.deepEqual(six.fills.map(({corners,gold,at})=>({corners:[...corners].sort(),gold,at})),triangles)
  for(const [i,{at}] of six.fills.entries()){
    assert.equal(sketch(at-.02).fills[i].light,0)
    assert.equal(sketch(at+.15).fills[i].light,1)
  }
  assert.deepEqual(sketch(0,true).fills,six.fills)
  assert.match(news[0].day,/10 math results/)
  assert.match(narration[0][1],/faster than exponentially/)
  assert.match(text('november.html'),/problem 183.*?five stars.*?six.*?16 stars/i)
})

test('Every two-color drawing on six stars has at least two single-color triangles',()=>{
  // Assign one bit to each of the 15 lines, then test the 20 triples.
  const pairs=sketch(5).strokes.map(({from,to})=>[from,to])
  const masks=[]
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)for(let k=j+1;k<6;k++){
    const inTriangle=v=>v===i||v===j||v===k
    masks.push(pairs.reduce((m,[a,b],n)=>inTriangle(a)&&inTriangle(b)?m|(1<<n):m,0))
  }
  let minimum=20
  for(let bits=0;bits<(1<<15);bits++){
    let n=0
    for(const mask of masks)if((bits&mask)===mask||!(bits&mask))n++
    minimum=Math.min(n,minimum)
  }
  assert.equal(minimum,2)
})

test('The August lead sheet, waveform and screen actions use one clock',()=>{
  const abc=text('art/august/August.abc')
  assert.match(abc,/^M:4\/4$/m)
  assert.match(abc,/^Q:1\/4=138$/m)
  assert.equal(cues.tempo,138)
  const bars=abc.split('\n').filter(l=>l.startsWith('"'))
    .flatMap(l=>l.split('|').filter(b=>b.startsWith('"'))).map(b=>b.replace(/^"[^"]+"/,''))
  assert.equal(bars.length,cues.bars)
  assert.equal(Math.ceil((august.end-1)/(4*beat)),bars.length)
  for(const [i,bar] of bars.entries()){
    const notes=bar.match(/[a-gA-Gz][,']?\d*-?/g)
    assert.equal(notes?.join(''),bar)
    assert.equal(notes.reduce((sum,n)=>sum+Number(n.match(/\d+/)?.[0]??1),0),8,'Bar '+(i+1))
    if(bar.endsWith('-'))assert.ok(bars[i+1]?.startsWith(bar.match(/([a-gA-G][,']?)\d*-$/)[1]))
  }
  const sound=json('art/august/waveform.json')
  assert.equal(sound.length,300)
  assert.ok(sound.every(v=>v>=0&&v<=255)&&new Set(sound).size>75)
  assert.equal(cues.results.length,10)
  assert.equal(cues.days.length,3)
  assert.equal(cues.workers.length,4)
  assert.equal(leaves.length,14)
  assert.equal(leaves[0],cues.flip)
  assert.equal(leaves.at(-1),cues.stop)
  assert.equal(spokenBound(20),41.6)
  assert.equal(spokenBound(26),67.2)
  assert.equal(gameCount(58),0)
  assert.equal(gameCount(cues.board),183)
  assert.equal(agents,1200)
  assert.equal(joined,700)
})

test('The two chips use the same clock speed with a rewind between readings',()=>{
  const {start,again,rate}=cues.chip
  for(const [time,seconds,second] of [[start,5.99,false],[again,1.65,true]]){
    close(watch(time).elapsed,0)
    for(let n=1;n<=15;n++){
      const t=time+.1*n/rate
      const state=watch(t)
      close(state.elapsed,.1*n)
      assert.equal(state.second,second)
      assert.ok(!state.done)
    }
    const hold=watch(time+seconds/rate+.12)
    close(hold.elapsed,seconds)
    assert.ok(hold.done)
  }
  const halfway=watch(again-.35)
  assert.ok(halfway.rewind>0&&halfway.rewind<1)
  assert.ok(!halfway.second&&!halfway.done)
  close(watch(again-.03).elapsed,0)
})

test('Robot joints stay connected and the planted toe moves exactly with the track',()=>{
  const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v)
  assert.equal(clockText(raceTimes.old),'6:34.40')
  assert.equal(clockText(raceTimes.now),'2:21.64')
  for(const side of [0,1]){
    let prev
    for(let n=0;n<=6000;n++){
      const p=stride(august.race+n/1000,side)
      close(distance(p.hip,p.knee),lengths[0])
      close(distance(p.knee,p.foot),lengths[1])
      close(distance(p.shoulder,p.elbow),57)
      close(distance(p.elbow,p.hand),51)
      assert.ok(p.pivot[1]<=1e-8)
      if(p.contact){
        close(p.pivot[1],0)
        close(p.pivot[0]+p.ph*stepLength,83)
      }
      if(prev)for(const joint of ['hip','knee','foot','pivot','elbow','hand']){
        assert.ok(distance(prev[joint],p[joint])<2.35,joint+' at '+n+' ms')
      }
      prev=p
    }
  }
})

test('Skunky carries July’s pose over the cut and tracks both triangles, the plane and the storm',()=>{
  const first=watchFlight(0)
  close(first.nod,.015+.008*Math.sin(80*3.12))
  close(first.rise,1.81-1.3*Math.sin(80*3.52))
  close(first.reach,4)
  close(first.dx,-2)
  close(first.dy,-8)
  assert.ok(watchFlight(.65).dy>5&&watchFlight(3.1).dy< -12)
  assert.ok(watchFlight(cues.results[8]).dx<watchFlight(cues.results[9]).dx)
  assert.ok(watchFlight(6.52).dx>0&&watchFlight(8.83).dx< -8)
  assert.ok(watchFlight(9.93).dy>0)
  let previous=first
  for(let i=1;i<=780;i++){
    const pose=watchFlight(i/60)
    assert.ok(Math.abs(pose.nod-previous.nod)<.008)
    assert.ok(Math.abs(pose.rise-previous.rise)<.45)
    assert.ok(Math.abs(pose.reach-previous.reach)<.35)
    assert.equal(watchFlight(i/60,true).blink,0)
    previous=pose
  }
})

test('The same skyline fills the editor and the cabin window at the turn, in both orientations',()=>{
  assert.ok(display(august.editor,august.sign).hidden<through)
  assert.ok(intoCabin(cues.greeting.start)>.99)
  // Keep the pullback spread over more than three musical beats.
  assert.ok(intoCabin(31.41)>.15&&intoCabin(32.09)<.85)
  const next=display(august.sign,august.work)
  assert.ok(intoCabin(next.from)>.76&&next.full<signs[0])
  for(const [w,h] of [[320,760],[390,844],[768,1024],[1000,900],[1280,720],[1920,660],[3840,1080]]){
    const editor=shot(w,h,655,251,952,.665,.502)
    const cabin=shot(w,h,570,312,811,.532,.506)
    assert.equal(screenCamera(editor,29.12),editor)
    assert.equal(cabinCamera(cabin,32.6),cabin)
    const f=screenCamera(editor,through)
    assert.ok(f.left>510&&f.left+f.width<864&&f.top>225&&bottom(f)<356)
    const {x,y,sx,sy,slant}=projection(editor,through)
    const view=cabinCamera(cabin,through)
    assert.deepEqual(view,skyline(w,h,through))
    close(slant,0)
    for(const [u,v] of [[604,219],[724,239],[528,290]]){
      const [px,py]=at(view,u,v)
      close(px,x+sx*(u-604))
      close(py,y+sy*(v-219))
    }
    // Drift continues during the short interval with no frame around the city.
    assert.ok(at(cabinCamera(cabin,through+.1),604,219)[0]<x)
  }
})

test('Cabin pullback keeps the feet of the Pixel dock on the same points of the wooden sill',()=>{
  for(const [w,h] of [[390,844],[768,1024],[1280,720],[1920,650]]){
    const end=shot(w,h,570,312,Math.max(358,457*w/h),.532,.506)
    for(let i=0;i<=155;i++){
      const t=through+i/60
      const distant=cabinCamera(end,t),inside=interior(distant,t)
      const [a,b]=at(inside,414,416)
      const [c]=at(inside,814,416)
      for(const x of [497.5,642.5]){
        const y=495-.077*(x-570)
        const [px,py]=at(inside,x,y)
        close((px-a)/(c-a),(x-414)/400)
        close((py-b)/(c-a),(y-416)/400)
      }
      if(t>=32.57)assert.deepEqual(inside,distant)
    }
  }
})

test('One brush, two upright index fingers, then the right index points at the viewer',()=>{
  assert.equal(cues.greeting.speed,2.5)
  assert.equal(words.length,3)
  for(const [i,t] of signs.entries()){
    close(signTime(t),cues.greeting.strokes[i])
    close(words[i]-t,.42)
  }
  assert.ok(words[0]>signs[1]&&words[1]>signs[2]&&august.work-words[2]>3)
  const [nice,meet,you]=cues.greeting.strokes
  let before=Infinity
  for(let i=0;i<=40;i++){
    const t=1.19+(nice-1.19)*i/40
    const upper=hand(t,1),lower=hand(t,-1)
    assert.ok(upper.palm[1]>.94&&lower.palm[1]<-.94)
    assert.ok(upper.w[0]<before&&upper.w[1]<lower.w[1])
    assert.equal(upper.curl,0)
    assert.equal(lower.curl,0)
    close(lower.w[0],243)
    before=upper.w[0]
  }
  const r=hand(meet,1),l=hand(meet,-1)
  for(const h of [r,l]){
    const [index,...other]=h.fingers.map(f=>f.at(-1))
    assert.ok(h.palm[0]*h.side>.95)
    assert.ok(other.every(tip=>tip[1]-index[1]>60))
    assert.ok(Math.abs(index[0]-h.w[0])<3)
  }
  const gap=t=>hand(t,-1).fingers[2][1][0]-hand(t,1).fingers[2][1][0]
  assert.ok(gap(2.16)>80&&gap(meet)<15)
  assert.ok(l.fingers[0][3][0]-r.fingers[0][3][0]>60)
  const reach=hand(you,1)
  assert.ok(reach.fingers[0][3][2]>reach.w[2]+84&&hand(you,-1).w[1]>510)
  assert.ok(response(signs[2]).lift<-1)
  assert.ok(response(words[2]+.3).lift<-1)
  assert.ok(response(words[2]+.15).glance<-1&&response(words[2]+.51).glance>.65)
  assert.ok(response(words[2]+1.09).lift>-.2)
  assert.ok(response(words[2]+1.06).wave>.14&&response(words[2]+1.4).wave<-.21)
  assert.match(news.find(s=>s.at===august.sign).description,/Nice to meet you\./)
})

test('Finger segments keep their lengths as the wrists roll',()=>{
  const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
  for(const side of [1,-1]){
    const rest=hand(0,side)
    for(let i=0;i<=500;i++){
      const {fingers,forward,palm,thumb}=hand(i/100,side)
      for(const axis of [forward,palm,thumb])close(Math.hypot(...axis),1)
      for(const [digit,joints] of fingers.entries())for(let j=1;j<joints.length;j++){
        const lengths=rest.fingers[digit]
        close(distance(joints[j-1],joints[j]),distance(lengths[j-1],lengths[j]))
      }
    }
  }
})

test('The August engine and the two sails keep moving through the camera rise',()=>{
  let p=rail(-3.2)
  for(let i=-319;i<=703;i++){
    const q=rail(i/100)
    assert.ok(q.g>0&&q.g<p.g&&q.y<p.y)
    assert.ok(Math.hypot(q.x-p.x,q.y-p.y)<p.g*.14)
    p=q
  }
  assert.ok(rail(4.7).x>rail(2).x&&rail(6.1).x<rail(4.7).x)
  for(const near of [true,false])assert.ok(sails(0,near)-sails(6,near)>2*Math.PI)
})

test('Every printed character has an outline and the calendar stays pinned during the turn',()=>{
  const ink=json('art/august/ink.json')
  for(const ch of new Set('EstimateDayWithCodexmoreyearsweeks0123456789')){
    assert.ok(ink[ch].width>0&&ink[ch].paths.length>0,ch)
  }
  assert.equal(leafAt(0).edge,1)
  assert.equal(leafAt(1).edge,0)
  let previous=1
  for(let i=0;i<=100;i++){
    const {edge,map}=leafAt(i/100)
    assert.ok(edge>=0&&edge<=previous)
    previous=edge
    if(i<=54)assert.deepEqual(map(0,0),leafAt(0).map(0,0))
    for(const v of [0,.14,.75,1])assert.ok(map(1,v)[0]>map(0,v)[0])
  }
})

test('A leaf that goes turns its edge to us, or one every .28 s would light up the dark hall',()=>{
  const size=(map,to)=>{
    const rim=[0,1].flatMap(u=>Array.from({length:37},(_,j)=>map(u,(u?36-j:j)/36*to)))
    return Math.abs(rim.reduce((sum,[x,y],i)=>sum+x*rim[(i+1)%rim.length][1]-rim[(i+1)%rim.length][0]*y,0))/2
  }
  const whole=size(leafAt(0).map,1)
  for(let i=60;i<=100;i++){
    assert.ok(size(leafAt(i/100).map,1)<.42*whole,'wide, turn '+i/100)
    if(i>=65)assert.ok(size(leafAt(i/100,true).map,1)<.05*whole,'upright, turn '+i/100)
  }
})

test('August artwork preserves the resolution of each source layer in the streaming cut',async()=>{
  const {masters}=json('art/august/usage.json')
  assert.equal(masters.length,32)
  for(const m of masters){
    assert.equal(m.provider,'OpenRouter')
    assert.equal(m.model,'google/gemini-nano-banana-3')
    assert.match(m.sha256,/^[a-f0-9]{64}$/)
  }
  let original=0,streamed=0
  for(const name of names){
    assert.ok(masters.some(m=>m.name==='august-'+name))
    const path='public/august/'+name
    const src=path+'.webp',alt=name==='handset'?src:path+'.avif'
    const [a,b]=await Promise.all([src,alt].map(f=>sharp(f).metadata()))
    assert.deepEqual([a.width,a.height,a.hasAlpha],[b.width,b.height,b.hasAlpha])
    original+=statSync(src).size
    streamed+=statSync(alt).size
  }
  assert.ok(streamed<.75*original)
})

test('The forecast leads out of the eye over open sea, clear of the words and of Skunky',async()=>{
  // The passenger's drawings are made as soon as his file is read.
  globalThis.Path2D??=class{constructor(){return new Proxy(this,{get:()=>()=>{}})}}
  const {camera,gone,route}=await import('../src/august/orbit.ts')
  assert.deepEqual(route(0),[630,266])
  // Each day is about as long as the last and lies farther from the storm.
  const days=[0,1,2,3].map(i=>route(i/3)),steps=days.slice(1).map((p,i)=>Math.hypot(p[0]-days[i][0],p[1]-days[i][1]))
  assert.ok(Math.max(...steps)/Math.min(...steps)<1.12,steps.join())
  for(let u=.02;u<=1;u+=.02)assert.ok(route(u)[0]<route(u-.02)[0])
  for(const [w,h] of [[390,844],[720,1280],[768,1024],[1024,768],[1280,720],[1408,652]]){
    const f=camera(w,h,cues.days[2]+.3),small=w/h<1.12,size=small?Math.min(.0565*w,.032*h):Math.min(.0288*w,.052*h)
    const words=h*(small?.057:.1)+size*4.9
    for(const [i,p] of days.entries()){
      const [x,y]=at(f,...p),k=w/f.width,wide=i===3?118:84,tall=i===3?50:39
      assert.ok(x>.1*w&&x+wide*k<.78*w,`${w}x${h} day ${i}: ${(x/w).toFixed(2)}`)
      assert.ok(y>words&&y+tall*k<.86*h,`${w}x${h} day ${i}: ${(y/h).toFixed(2)}, words to ${(words/h).toFixed(2)}`)
    }
  }
  assert.ok(gone<11.65)
})

test('A torn calendar leaf stays below the words of an upright picture',()=>{
  for(const [w,h] of [[390,844],[720,1280],[768,1024],[900,900]]){
    const size=Math.min(.0565*w,.032*h),words=h*.057+size*7.7
    for(const t of [cues.flip,16,cues.stop+.4])for(let i=0;i<=20;i++){
      const {map}=leafAt(i/20,true),f=calendarCam(w,h,t)
      for(const u of [0,.5,1])for(let v=0;v<=1;v+=.05){
        const y=at(f,...map(u,v))[1]
        assert.ok(y>words,`${w}x${h}: ${(y/h).toFixed(3)} over ${(words/h).toFixed(3)} at turn ${i/20}`)
      }
    }
  }
})
