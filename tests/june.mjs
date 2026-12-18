import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
import {june,length,starts,cues,stationDistance,departDistance} from '../src/june/timing.ts'
import {news,narration} from '../src/june/copy.ts'
import {sentence} from '../src/february/copy.ts'
import {length as mayLength} from '../src/may/timing.ts'
import {at} from '../src/june/camera.ts'
import {deskCamera,nose,trackY,scale,slope,junction,engineView,platformCamera,platformY,
        horizon,stopY,stopNose,lantern,postX,postY,postScale,bezel} from '../src/june/framing.ts'
import {rallyAt} from '../src/june/board.ts'
import {reading} from '../src/june/clock.ts'
import {yields,drops,liquid,lensCenter} from '../src/june/lab.ts'
import {sewingAt} from '../src/june/seam.ts'
import {windowAt} from '../src/june/window.ts'
import {pins} from '../src/june/package.ts'

const read=p=>readFileSync(p,'utf8')
const close=(a,b,margin=1e-7)=>assert.ok(Math.abs(a-b)<=margin,a+' vs '+b)
const views=[[320,568],[390,844],[768,1024],[571,571],[1120,1000],[1366,768],[1440,900],[1600,600],[1920,525]]

test('June starts at 6:14 and its eight stories match the timed script and source jumps',()=>{
  const m=JSON.parse(read('research/outline/06.json'))
  const film=[m,...m.beats].filter(b=>b.film).sort((a,b)=>a.film.order-b.film.order)
  const ids=['m49','ace','m50','s29','s30','rare-case','b7','w44']
  assert.equal(mayLength,june.start)
  assert.equal(length,466)
  assert.deepEqual(film.map(s=>s.refs[0]),ids)
  assert.equal(m.seconds,92)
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
  assert.deepEqual(jumps.map(j=>Number(j[2])),[9,10,12,16,17,18,24,25])
  assert.equal((notes.match(/<details>/g)||[]).length,29)
  assert.ok(!notes.includes('undefined'))
  for(const link of ['claude-fable-5-mythos-5','ai.sony/archive/','redeploying-fable-5','1stproof.org',
     'ai-chemist-improves-reaction','42529462','theguardian.com/global-development','newsroom.ibm.com'])assert.ok(notes.includes(link),link)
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
    assert.ok(60*words<=150*(end-n.at-1.5),n.day)
  }
  const sony=news.filter(n=>n.at>=june.ace&&n.at<june.stop)
  assert.deepEqual(sony.map(n=>n.day),['June 10, 2026','June 10, 2026'])
  assert.match(sentence(sony[0].lines),/Sony reported/)
  assert.ok(sony.every(n=>!sentence(n.lines).includes('April')))
  assert.match(read('june.html'),/On April 21, it won both matches against Miu Hirano/)
  assert.deepEqual(news.filter(n=>n.quiet).map(n=>n.at),[june.stop,june.seam])
  assert.match(narration.at(-2)[1],/robot training.*no extra pay/)
  assert.match(narration.at(-1)[1],/test chip/)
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
  close(stopNose(cues.halt),stopNose(june.proof))
  assert.ok(stopNose(cues.halt)<postX-31*postScale)
  let prev=Infinity
  for(let j=0;j<350;j++){
    const t=cues.brake+j/100
    const forward=stationDistance(t)-stationDistance(t+.01)
    assert.ok(forward>=-1e-8&&forward<=prev+1e-8)
    prev=forward
  }
})

test('A single locomotive crosses the pillar, both rails line up, and the signal becomes the watch',()=>{
  for(const [w,h] of views){
    for(const t of [6.75,7.18,7.36,junction]){
      const room=deskCamera(w,h,t)
      const [x,y]=at(room,nose(t),trackY(nose(t)))
      const e=engineView(platformCamera(w,h,t),t)
      close(e.x,x);close(e.y,y);close(e.mag,scale*w/room.width);close(e.shear,slope)
    }
    for(let t=22.42;t<=24.24;t+=.02){
      close(at(platformCamera(w,h,t),0,platformY)[1],at(horizon(w,h,t),0,stopY)[1])
    }
    const t=35.1,f=horizon(w,h,t),q=bezel(w,h,t)
    const lens=at(f,postX,postY)
    close(lens[0],q.x);close(lens[1],q.y);close(postScale*34*w/f.width,q.main)
  }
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
  const bottom=liquid(0,june.lab).level
  close(bottom,liquid(1,june.lab).level)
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
  for(const [w,h] of views){
    const [x,y]=lensCenter(w,h,57.12)
    assert.ok(x>w/2&&x<w&&y>.33*h&&y<.85*h)
  }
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
  close(windowAt(june.silicon+.56).light,1)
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
