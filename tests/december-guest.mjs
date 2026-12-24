import test from 'node:test'
import assert from 'node:assert/strict'
import {Guest,lead,linger} from '../src/december/guest.ts'
import {at,clearing,settling,unveiled} from '../src/december/timing.ts'
import {folio} from '../src/december/media.ts'
import {duration,prelude} from '../src/opus/cues.ts'
import {tail} from '../src/opus/berth.ts'

const frame=1/60
// Record what the chapter asks of the film, without a browser.
function screening({ready=true,fonts=true,tail}={}){
  const log=[],drawn=[],station=[]
  let live=0
  globalThis.document={
    createElement:()=>({width:300,height:150}),
    fonts:{check:()=>fonts}
  }
  const art=Object.fromEntries(folio.map(k=>[k,{naturalWidth:ready?1:0}]))
  const guest=new Guest(art,canvas=>{
    live++;log.push('make')
    return {
      tail,
      resize(w,h){canvas.width=w;canvas.height=h;log.push('resize '+w+'x'+h)},
      prepareNext(t){log.push(['warm',t])},
      frameAt(t,low){log.push(['draw',t,low])},
      dispose(){live--;log.push('dispose')}
    }
  })
  const c={globalAlpha:1,save(){},restore(){},drawImage(){drawn.push(this.globalAlpha)}}
  const set=(t,low=false,w=1920,h=1080)=>({c,w,h,t,low})
  const over=(t,...rest)=>guest.handOver(set(t,...rest),()=>station.push(t))
  return {guest,log,drawn,station,set,over,count:kind=>log.filter(e=>e===kind||e[0]===kind).length,live:()=>live}
}

test('Claude’s film is built once, a few seconds early, and warmed on its first frame',()=>{
  const {guest,log,count,live}=screening()
  for(let t=at.opus-lead-1;t<at.opus-lead;t+=frame)guest.ahead(t,1920,1080)
  assert.equal(live(),0)
  for(let t=at.opus-lead;t<at.opus;t+=frame)guest.ahead(t,1920,1080)
  assert.equal(count('make'),1)
  assert.equal(log[1],'resize 1920x1080')
  assert.ok(log.filter(e=>e[0]==='warm').every(([,t])=>t===-prelude))
  assert.equal(count('draw'),0)
})
test('It waits for its art and typefaces before it is built ahead',()=>{
  for(const missing of [{ready:false},{fonts:false}]){
    const {guest,live}=screening(missing)
    guest.ahead(at.opus-1,1920,1080)
    assert.equal(live(),0)
  }
})
test('The typefaces, then the film: one thing a step, and a jump waits for neither',()=>{
  const {guest,count,set}=screening()
  let looks=0
  const {check}=document.fonts;document.fonts.check=f=>{looks++;return check(f)}
  guest.ahead(at.opus-lead,1920,1080)
  assert.ok(looks>0);assert.equal(count('make'),0)
  const first=looks
  for(let i=1;i<9;i++)guest.ahead(at.opus-lead+i*frame,1920,1080)
  assert.equal(count('make'),1);assert.equal(count('warm'),8);assert.equal(looks,first)
  guest.release();guest.draw(set(at.opus+3))
  assert.equal(count('make'),2);assert.equal(count('draw'),1)
})
test('A run through both cuts shows the last frame under the station and then lets go',()=>{
  const {guest,log,drawn,set,count,live,over}=screening()
  for(let f=Math.round((at.pretraining-1)*60);f<Math.round(at.pretraining*60);f++){
    guest.ahead(f/60,1920,1080);guest.draw(set(f/60))
  }
  assert.ok(Math.abs(log.at(-1)[1]-(duration-frame))<1e-6)
  assert.ok(drawn.every(a=>a===1))
  drawn.length=0
  for(let f=0;f<=60*linger+1;f++){
    const t=at.pretraining+f*frame
    guest.settle(t);over(t)
  }
  assert.deepEqual(log.filter(e=>e[0]==='draw').at(-1),['draw',duration,undefined])
  assert.ok(Math.abs(drawn[0]-clearing(at.pretraining))<1e-9)
  assert.ok(drawn.every((a,i)=>i===0||a<drawn[i-1])&&drawn.length===12,drawn.length)
  assert.equal(live(),0)
  assert.equal(count('make'),count('dispose'))
})
test('A jump to the station builds nothing and shows no ghost',()=>{
  for(const visit of [false,true]){
    const {guest,drawn,set,count,over}=screening()
    if(visit){guest.draw(set(at.opus+20));drawn.length=0}
    const before=count('draw')
    for(const t of [at.pretraining,at.pretraining+frame]){
      guest.ahead(t,1920,1080);over(t)
    }
    assert.equal(drawn.length,0)
    assert.equal(count('draw'),before)
    assert.equal(count('make'),visit?1:0)
  }
})
test('A jump out of the last half second, or back to the cut, leaves no ghost either',()=>{
  for(const from of [.45,.2,.12]){
    const {guest,drawn,set,over}=screening()
    guest.draw(set(at.pretraining-from));drawn.length=0
    for(let i=0;i<3;i++)over(at.pretraining)
    assert.equal(drawn.length,0,from+' s before the cut')
  }
  const {guest,drawn,set,over}=screening()
  guest.draw(set(at.pretraining-frame));drawn.length=0
  for(let f=0;f<30;f++)over(at.pretraining+f*frame)
  assert.equal(drawn.length,12)
  over(at.pretraining);over(at.pretraining+frame)
  assert.equal(drawn.length,12)
})
test('A resize in the middle of the dissolve draws it again',()=>{
  const {guest,drawn,set,log,over}=screening()
  guest.draw(set(at.pretraining-frame));over(at.pretraining+.05);drawn.length=0
  over(at.pretraining+.05,false,1080,1920)
  assert.equal(drawn.length,1)
  assert.ok(log.includes('resize 1080x1920'))
})
test('Every exit frees the context, and each visit starts on a new canvas',()=>{
  const {guest,set,count,live}=screening()
  for(const away of [0,at.astra+3,at.opus-lead-frame,at.pretraining+linger+frame,at.cosmos+2]){
    guest.draw(set(at.opus+12))
    assert.equal(live(),1)
    guest.settle(away)
    assert.equal(live(),0)
  }
  assert.equal(count('make'),5)
  guest.draw(set(at.opus));guest.release();guest.release()
  assert.equal(count('dispose'),6)
})
test('A resize keeps the film and reduced motion skips the dissolve',()=>{
  const {guest,log,drawn,set,count,over}=screening()
  guest.draw(set(at.pretraining-frame))
  guest.draw(set(at.pretraining-frame,false,1080,1920))
  assert.equal(count('make'),1)
  assert.ok(log.includes('resize 1080x1920'))
  guest.draw(set(at.pretraining-frame,true))
  assert.equal(log.at(-1)[2],true)
  drawn.length=0
  over(at.pretraining+.05,true)
  assert.equal(drawn.length,0)
})
test('Where the station folds up in the film, the painted one waits until they match',()=>{
  const {guest,log,drawn,station,set,over,live}=screening({tail})
  guest.draw(set(at.pretraining-frame));drawn.length=0
  let waits=0
  for(let f=0;f<=60*linger+1;f++){const t=at.pretraining+f*frame;guest.settle(t);waits+=over(t)}
  const played=log.filter(e=>e[0]==='draw').map(e=>e[1]).slice(1)
  // The film runs on at its own speed and stops on its last frame.
  assert.ok(Math.abs(played[0]-duration)<1e-6)
  for(let i=1;i<played.length;i++)assert.ok(Math.abs(Math.min(frame,duration+tail-played[i-1])-(played[i]-played[i-1]))<1e-6,i)
  assert.ok(played.at(-1)<=duration+tail)
  // It covers the station whole, then gives way to it once.
  const whole=drawn.filter(a=>a===1).length
  assert.ok(whole>=24&&whole<=27,whole)
  assert.ok(drawn.slice(whole).every((a,i,l)=>i===0||a<l[i-1]))
  assert.equal(station.length,60*linger+2-whole)
  assert.ok(waits>=60*linger-1&&live()===0)
})
test('The headline comes up as the pictures change over, whichever way that happens',()=>{
  assert.equal(settling(at.pretraining),0)
  assert.equal(settling(at.pretraining+unveiled+.2),1)
  assert.ok(clearing(at.pretraining+tail,tail)===0&&clearing(at.pretraining+unveiled,tail)<1)
  assert.equal(clearing(at.pretraining-frame,tail),0)
})
test('A jump into the station shows it straight away, with its headline on time',()=>{
  const {station,drawn,over}=screening({tail})
  assert.equal(over(at.pretraining+.1),false)
  assert.equal(station.length,1);assert.equal(drawn.length,0)
})
