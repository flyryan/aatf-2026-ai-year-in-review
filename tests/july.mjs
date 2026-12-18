import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {length as previous} from '../src/june/timing.ts'
import {length,july,beat,leave,signalAt,results,kicks,travel,moves,replayTime,records,recovered,marks,exposure} from '../src/july/timing.ts'
import {news,narration} from '../src/july/copy.ts'
import {sentence} from '../src/february/copy.ts'
import {game,pass,field,runner,XI} from '../src/july/pitch.ts'
import {breachTip,strike} from '../src/july/archive.ts'
import {impact,debris} from '../src/july/fracture.ts'
import {remember,lastTurn,fromMoves,solvedAt} from '../src/march/turn.ts'
import {crossingSeconds,distance} from '../src/march/route.ts'

const close=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)
const same=(a,b)=>{assert.equal(a.length,b.length);a.forEach((v,i)=>close(v,b[i]))}
const text=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')

test('July runs 44 bars after June and uses the written tempo for its train, scoreboard and kicks',()=>{
  assert.equal(previous,498)
  assert.equal(july.start,previous)
  assert.equal(length,578)
  assert.match(text('art/july/July.abc'),/^Q:1\/4=132$/m)
  assert.match(text('art/july/July.abc'),/^M:4\/4$/m)
  close(44*4*beat,july.end)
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

test('The five notes from the opening return over the globe and the lead sheet fits July',()=>{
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
  close(impact,31)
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

test('The vault reads 17,000 distinct marks in order and returns to the same point on a seek',()=>{
  assert.equal(records,17000)
  assert.equal(recovered(july.trace),0)
  let last=0
  const frames=Array.from({length:421},(_,i)=>july.trace+i/60)
  const counts=frames.map(recovered)
  for(const n of counts){
    assert.ok(Number.isInteger(n)&&last<=n&&n<=records)
    last=n
  }
  assert.equal(last,records)
  assert.deepEqual(frames.reverse().map(recovered),counts.reverse())
})

test('The finale keeps either order of March moves but fits both into the same music',()=>{
  assert.deepEqual(moves([]).map(s=>s.action),['release','turn'])
  for(const order of [['release','turn'],['turn','release']]){
    const input=order.map((action,i)=>({action,at:i*19+3.2}))
    remember(input)
    input[0].at=4.6
    const saved=lastTurn()
    assert.equal(saved[0].at,3.2)
    const replay=moves(saved)
    assert.deepEqual(replay.map(s=>s.action),order)
    same(replay.map(s=>s.at),[0,2*beat])
    for(const {at} of replay)close(replayTime(replay,at),at)
    const reference=moves([])
    const finish=solvedAt(reference)
    for(let t=finish-crossingSeconds;t<finish+.51;t+=1/60){
      const actual=fromMoves(replay,replayTime(replay,t))
      const expected=fromMoves(reference,t)
      close(actual.travel,expected.travel)
      close(actual.finish,expected.finish)
      close(actual.turn,1)
    }
    assert.ok(solvedAt(replay)+158*beat<77.87)
    const first=fromMoves(replay,beat)
    assert.equal(first.turn>0,order[0]==='turn')
    assert.equal(first.travel>0,order[0]==='release')
    for(const reduced of [false,true]){
      const end=fromMoves(replay,77.87-158*beat,reduced)
      close(end.travel,distance)
      close(end.turn,1)
    }
  }
})
